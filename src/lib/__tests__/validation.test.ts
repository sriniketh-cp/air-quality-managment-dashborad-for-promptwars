import { describe, expect, it } from 'vitest';
import { computeIndianNaqi } from '@/lib/aqi';
import {
  clampNumber,
  sanitizeAqiContext,
  sanitizePartialProfile,
  sanitizeText,
  validateProfilePayload,
} from '@/lib/server/validation';

describe('Server Input Sanitization & Validation', () => {
  it('strips HTML angle brackets and control characters from text', () => {
    expect(sanitizeText('  <script>New Delhi</script>\n\t ', 80)).toBe(
      'scriptNew Delhi/script'
    );
    expect(sanitizeText(12345, 50)).toBe('');
  });

  it('clamps numeric boundaries safely', () => {
    expect(clampNumber('999', 1, 20, 2)).toBe(20);
    expect(clampNumber('-5', 1, 20, 2)).toBe(1);
    expect(clampNumber('not-a-number', 1, 20, 2)).toBe(2);
  });

  it('validates complete household profile and rejects invalid inputs', () => {
    const badCity = validateProfilePayload({ city: 'A', latitude: 28, longitude: 77 });
    expect(badCity.ok).toBe(false);

    const badCoords = validateProfilePayload({
      city: 'Delhi',
      latitude: 190,
      longitude: 77,
    });
    expect(badCoords.ok).toBe(false);

    const valid = validateProfilePayload({
      city: 'New Delhi',
      locality: 'Rohini',
      country: 'India',
      latitude: 28.7041,
      longitude: 77.1025,
      householdSize: 50,
      hasChildren: true,
      commuteMode: 'unknown_mode',
      monthlyBudgetInr: 1200,
    });
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.profile.householdSize).toBe(20);
      expect(valid.profile.commuteMode).toBe('public_transit');
      expect(valid.profile.budgetTier).toBe('moderate');
    }
  });

  it('sanitizes untrusted AQI context and partial profile overrides', () => {
    expect(sanitizePartialProfile(null)).toBeNull();
    expect(sanitizePartialProfile({ city: '' })).toBeNull();

    const safeAqi = sanitizeAqiContext({
      locationLabel: '<img src=x>Pune',
      indexValue: 9999,
      pollutants: { pm25: -10, pm10: 120.456 },
    });
    expect(safeAqi?.locationLabel).toBe('img src=xPune');
    expect(safeAqi?.indexValue).toBe(1000);
    expect(safeAqi?.pollutants?.pm25).toBeNull();
    expect(safeAqi?.pollutants?.pm10).toBe(120.5);
  });

  it('caps CPCB NAQI at 500 for extreme PM2.5 and handles negative readings', () => {
    const extreme = computeIndianNaqi({
      pm25: 950,
      pm10: null,
      no2: null,
      so2: null,
      co: null,
      o3: null,
    });
    expect(extreme.naqi).toBe(500);

    const negative = computeIndianNaqi({
      pm25: -5,
      pm10: null,
      no2: null,
      so2: null,
      co: null,
      o3: null,
    });
    expect(negative.naqi).toBeNull();
  });
});
