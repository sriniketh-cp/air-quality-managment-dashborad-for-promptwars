import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockCookieMap = new Map<string, string>();

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => {
      const value = mockCookieMap.get(name);
      return value ? { name, value } : undefined;
    },
  }),
}));

import { POST as aiChatPost } from '@/app/api/ai/chat/route';
import { POST as aiRoutinePost, PATCH as aiRoutinePatch } from '@/app/api/ai/routine/route';
import { GET as aqiGet } from '@/app/api/aqi/route';
import { GET as challengesGet, POST as challengesPost } from '@/app/api/challenges/route';
import { GET as geocodeGet } from '@/app/api/geocode/route';
import { GET as impactGet, POST as impactPost } from '@/app/api/impact/route';
import {
  DELETE as profileDelete,
  GET as profileGet,
  PUT as profilePut,
} from '@/app/api/profile/route';

describe('API Route Integration Tests', () => {
  const originalFetch = global.fetch;
  const originalGeminiKey = process.env.GEMINI_API_KEY;

  beforeEach(() => {
    mockCookieMap.clear();
    mockCookieMap.set('bw_session', 'test-session-id-1234567890');
  });

  afterEach(() => {
    global.fetch = originalFetch;
    if (originalGeminiKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalGeminiKey;
    }
    vi.restoreAllMocks();
  });

  it('handles profile PUT, GET, validation error, and DELETE', async () => {
    const badReq = new NextRequest('http://localhost/api/profile', {
      method: 'PUT',
      body: JSON.stringify({ city: 'X', latitude: 28, longitude: 77 }),
    });
    const badRes = await profilePut(badReq);
    expect(badRes.status).toBe(400);

    const goodReq = new NextRequest('http://localhost/api/profile', {
      method: 'PUT',
      body: JSON.stringify({
        city: 'Bengaluru',
        locality: 'Indiranagar',
        country: 'India',
        latitude: 12.9716,
        longitude: 77.5946,
        householdSize: 4,
        hasChildren: true,
        commuteMode: 'public_transit',
      }),
    });
    const putRes = await profilePut(goodReq);
    expect(putRes.status).toBe(200);

    const getRes = await profileGet();
    const getBody = (await getRes.json()) as { profile: { city: string } | null };
    expect(getBody.profile?.city).toBe('Bengaluru');

    const delRes = await profileDelete();
    expect(delRes.status).toBe(200);
    const afterDel = (await (await profileGet()).json()) as { profile: null };
    expect(afterDel.profile).toBeNull();
  });

  it('validates /api/geocode queries and returns mocked results', async () => {
    const shortRes = await geocodeGet(
      new NextRequest('http://localhost/api/geocode?q=a')
    );
    expect(shortRes.status).toBe(400);

    global.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          results: [
            {
              id: 1,
              name: 'Pune',
              admin1: 'Maharashtra',
              country: 'India',
              latitude: 18.5204,
              longitude: 73.8567,
            },
          ],
        }),
        { status: 200 }
      )
    );

    const okRes = await geocodeGet(
      new NextRequest('http://localhost/api/geocode?q=Pune')
    );
    expect(okRes.status).toBe(200);
    const data = (await okRes.json()) as { results: Array<{ name: string }> };
    expect(data.results[0].name).toBe('Pune');
  });

  it('handles /api/aqi validation, live success, and upstream 503 unavailable state', async () => {
    const badRes = await aqiGet(
      new NextRequest('http://localhost/api/aqi?lat=999&lon=77')
    );
    expect(badRes.status).toBe(400);

    global.fetch = vi.fn().mockResolvedValue(new Response('upstream down', { status: 500 }));
    const failRes = await aqiGet(
      new NextRequest('http://localhost/api/aqi?lat=19.076&lon=72.877')
    );
    expect(failRes.status).toBe(503);

    global.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          latitude: 28.61,
          longitude: 77.21,
          timezone: 'Asia/Kolkata',
          current: {
            time: '2026-11-29T08:00',
            pm2_5: 145,
            pm10: 230,
            nitrogen_dioxide: 52,
            us_aqi: 198,
          },
          hourly: {
            time: ['2026-11-29T07:00', '2026-11-29T08:00'],
            pm2_5: [130, 145],
            pm10: [210, 230],
            us_aqi: [188, 198],
          },
        }),
        { status: 200 }
      )
    );

    const okRes = await aqiGet(
      new NextRequest('http://localhost/api/aqi?lat=28.61&lon=77.21&label=Delhi&scale=IN_NAQI')
    );
    expect(okRes.status).toBe(200);
    const snap = (await okRes.json()) as {
      isDemo: boolean;
      inNaqi: number;
      pollutants: { pm25: number; so2: number | null };
    };
    expect(snap.isDemo).toBe(false);
    expect(snap.inNaqi).toBeGreaterThan(300);
    expect(snap.pollutants.pm25).toBe(145);
    expect(snap.pollutants.so2).toBeNull();
  });

  it('handles /api/ai/chat validation, missing key, valid Gemini JSON, and invalid Gemini JSON', async () => {
    const shortReq = new NextRequest('http://localhost/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ question: 'hi' }),
    });
    expect((await aiChatPost(shortReq)).status).toBe(400);

    delete process.env.GEMINI_API_KEY;
    const noKeyReq = new NextRequest('http://localhost/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ question: 'Is it safe to jog outside today?' }),
    });
    expect((await aiChatPost(noKeyReq)).status).toBe(503);

    process.env.GEMINI_API_KEY = 'fake-test-key';
    global.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      situationAssessment: 'PM2.5 is elevated.',
                      recommendedActions: ['Exercise indoors'],
                      implementationSteps: ['Close windows during peak hours'],
                      estimatedImpact: 'Reduces exposure',
                      reasoning: 'High particulate matter',
                      medicalDisclaimer: 'Consult a doctor for severe symptoms.',
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200 }
      )
    );

    const okReq = new NextRequest('http://localhost/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ question: 'Is it safe to jog outside today?' }),
    });
    const okRes = await aiChatPost(okReq);
    expect(okRes.status).toBe(200);
    const okBody = (await okRes.json()) as { answer: { recommendedActions: string[] } };
    expect(okBody.answer.recommendedActions[0]).toBe('Exercise indoors');

    // Malformed Gemini JSON response
    global.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: 'not valid json' }] } }],
        }),
        { status: 200 }
      )
    );
    const badAiReq = new NextRequest('http://localhost/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ question: 'Unique malformed response test question?' }),
    });
    expect((await aiChatPost(badAiReq)).status).toBe(503);
  });

  it('generates and toggles daily routine items via /api/ai/routine', async () => {
    process.env.GEMINI_API_KEY = 'fake-test-key';
    global.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      aqiSummary: 'Poor air quality today.',
                      items: [
                        {
                          id: 'morning-1',
                          timeSlot: '7:00 AM',
                          category: 'Morning',
                          title: 'Keep windows closed',
                          action: 'Wait until 1 PM to ventilate.',
                          whyItMatters: 'Avoids morning smog inversion.',
                          alternative: 'Use exhaust fan briefly.',
                        },
                      ],
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200 }
      )
    );

    const genRes = await aiRoutinePost(
      new NextRequest('http://localhost/api/ai/routine', {
        method: 'POST',
        body: JSON.stringify({}),
      })
    );
    expect(genRes.status).toBe(200);

    const patchRes = await aiRoutinePatch(
      new NextRequest('http://localhost/api/ai/routine', {
        method: 'PATCH',
        body: JSON.stringify({ itemId: 'morning-1', completed: true }),
      })
    );
    expect(patchRes.status).toBe(200);
    const patched = (await patchRes.json()) as {
      routine: { items: Array<{ completed: boolean }> };
    };
    expect(patched.routine.items[0].completed).toBe(true);
  });

  it('logs impact actions and updates community challenges', async () => {
    const badImpact = await impactPost(
      new NextRequest('http://localhost/api/impact', {
        method: 'POST',
        body: JSON.stringify({ presetId: 'non-existent' }),
      })
    );
    expect(badImpact.status).toBe(400);

    const okImpact = await impactPost(
      new NextRequest('http://localhost/api/impact', {
        method: 'POST',
        body: JSON.stringify({ presetId: 'metro_instead_of_car' }),
      })
    );
    expect(okImpact.status).toBe(200);
    const getImp = (await (await impactGet()).json()) as {
      summary: { totalCo2AvoidedKg: number };
    };
    expect(getImp.summary.totalCo2AvoidedKg).toBeGreaterThanOrEqual(1.4);

    const chalList = (await (await challengesGet()).json()) as {
      challenges: Array<{ id: string }>;
    };
    expect(chalList.challenges.length).toBeGreaterThanOrEqual(5);

    const joinRes = await challengesPost(
      new NextRequest('http://localhost/api/challenges', {
        method: 'POST',
        body: JSON.stringify({
          challengeId: 'smoke-free-household',
          action: 'increment',
        }),
      })
    );
    expect(joinRes.status).toBe(200);
  });
});
