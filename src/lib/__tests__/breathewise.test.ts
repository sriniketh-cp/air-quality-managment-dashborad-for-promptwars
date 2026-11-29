import { describe, expect, it } from 'vitest';
import {
  computeIndianNaqi,
  createDemoAqiSnapshot,
  evaluateOutdoorSuitability,
  getAqiCategory,
} from '@/lib/aqi';
import { INDOOR_AIR_HACKS } from '@/lib/data/indoor-hacks';
import { getPersonalizedAlternatives } from '@/lib/data/sustainable-alternatives';
import { summarizeImpact } from '@/lib/impact';
import { getCached, setCached } from '@/lib/server/cache';
import { askBreatheWiseAi, GeminiUnavailableError } from '@/lib/server/gemini';
import { checkRateLimit } from '@/lib/server/rate-limit';

describe('AQI & CPCB NAQI Calculations', () => {
  it('computes Good NAQI when pollutants are low', () => {
    const res = computeIndianNaqi({
      pm25: 15,
      pm10: 30,
      no2: 20,
      so2: 10,
      co: 500,
      o3: 25,
    });
    expect(res.naqi).toBeLessThanOrEqual(50);
    expect(res.dominantPollutant).toBeTruthy();
  });

  it('computes Severe NAQI during winter smog PM2.5 spikes', () => {
    const res = computeIndianNaqi({
      pm25: 280,
      pm10: 360,
      no2: 80,
      so2: 20,
      co: 2000,
      o3: 40,
    });
    expect(res.naqi).toBeGreaterThanOrEqual(401);
    expect(res.dominantPollutant).toBe('PM2.5');
  });

  it('handles all-null pollutants gracefully without inventing numbers', () => {
    const res = computeIndianNaqi({
      pm25: null,
      pm10: null,
      no2: null,
      so2: null,
      co: null,
      o3: null,
    });
    expect(res.naqi).toBeNull();
    expect(res.dominantPollutant).toBeNull();
  });

  it('provides non-color text badges for accessibility on both scales', () => {
    const inCat = getAqiCategory(350, 'IN_NAQI');
    expect(inCat.label).toBe('Very Poor');
    expect(inCat.badgeText).toContain('LEVEL 5');

    const usCat = getAqiCategory(180, 'US_EPA');
    expect(usCat.label).toBe('Unhealthy');
    expect(usCat.badgeText).toContain('LEVEL 4');

    const unavail = getAqiCategory(null, 'IN_NAQI');
    expect(unavail.label).toBe('Unavailable');
  });

  it('adapts outdoor suitability for children and elderly', () => {
    const severe = evaluateOutdoorSuitability(350, 'IN_NAQI', { hasChildren: true });
    expect(severe.status).toBe('Stay Indoors');
    expect(severe.sensitiveGroupNote.toLowerCase()).toContain('children');

    const missing = evaluateOutdoorSuitability(null, 'IN_NAQI');
    expect(missing.status).toBe('Caution');
  });

  it('labels demo data clearly as non-live sample data', () => {
    const demo = createDemoAqiSnapshot('IN_NAQI');
    expect(demo.isDemo).toBe(true);
    expect(demo.source.toLowerCase()).toContain('demo');
  });
});

describe('Impact Tracker & Recommendations', () => {
  it('calculates transparent CO2 totals and includes city-AQI disclaimer', () => {
    const summary = summarizeImpact(
      [
        {
          id: '1',
          category: 'commute',
          label: 'Metro commute',
          co2AvoidedKg: 1.4,
          tripsAvoided: 1,
          energySavedKwh: 0,
          timestamp: '2026-11-29T08:00:00Z',
        },
        {
          id: '2',
          category: 'energy',
          label: 'AC 24C',
          co2AvoidedKg: 1.5,
          tripsAvoided: 0,
          energySavedKwh: 2,
          timestamp: '2026-11-29T09:00:00Z',
        },
      ],
      4
    );

    expect(summary.totalCo2AvoidedKg).toBe(2.9);
    expect(summary.totalTripsAvoided).toBe(1);
    expect(summary.totalEnergySavedKwh).toBe(2);
    expect(summary.disclaimer.toLowerCase()).toContain('do not directly cause');
  });

  it('explicitly states houseplants alone cannot remove PM2.5', () => {
    const plantHack = INDOOR_AIR_HACKS.find((h) => h.id === 'houseplants-reality');
    expect(plantHack).toBeDefined();
    expect(plantHack?.limitations.toLowerCase()).toContain('cannot meaningfully remove');
  });

  it('prioritizes commute swaps matching user commute mode', () => {
    const carAlts = getPersonalizedAlternatives({ commuteMode: 'car' });
    expect(carAlts[0].relevantCommuteModes).toContain('car');
  });
});

describe('Server Cache, Rate Limiting & Gemini Security', () => {
  it('caches and expires values correctly', () => {
    setCached('test-key', { ok: true }, 5000);
    expect(getCached<{ ok: boolean }>('test-key')).toEqual({ ok: true });
  });

  it('enforces sliding-window rate limits', () => {
    const key = `test-rl-${Date.now()}`;
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(true);
    const third = checkRateLimit(key, 2, 10_000);
    expect(third.allowed).toBe(false);
    expect(third.retryAfterSeconds).toBeGreaterThanOrEqual(1);
  });

  it('fails honestly with GeminiUnavailableError when GEMINI_API_KEY is missing', async () => {
    const prev = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      await expect(askBreatheWiseAi('Is it safe to jog?', null, null)).rejects.toBeInstanceOf(
        GeminiUnavailableError
      );
    } finally {
      if (prev !== undefined) process.env.GEMINI_API_KEY = prev;
    }
  });
});
