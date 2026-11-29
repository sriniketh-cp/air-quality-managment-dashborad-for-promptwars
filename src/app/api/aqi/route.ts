import { NextRequest, NextResponse } from 'next/server';
import { getCached, setCached } from '@/lib/server/cache';
import { attachSessionCookie, fetchWithTimeout } from '@/lib/server/http';
import {
  transformOpenMeteoToSnapshot,
  type OpenMeteoAirQualityResponse,
} from '@/lib/server/open-meteo';
import { getOrCreateSessionId, getSessionProfile } from '@/lib/server/store';
import { sanitizeText } from '@/lib/server/validation';
import type { AqiScale } from '@/types/breathewise';

export async function GET(req: NextRequest) {
  const latStr = req.nextUrl.searchParams.get('lat');
  const lonStr = req.nextUrl.searchParams.get('lon');
  const label =
    sanitizeText(req.nextUrl.searchParams.get('label'), 120) || 'Selected Location';
  const scale: AqiScale =
    req.nextUrl.searchParams.get('scale') === 'US_EPA' ? 'US_EPA' : 'IN_NAQI';

  const lat = Number(latStr);
  const lon = Number(lonStr);

  if (
    !latStr ||
    !lonStr ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    return NextResponse.json(
      { error: 'Valid latitude (-90..90) and longitude (-180..180) are required.' },
      { status: 400 }
    );
  }

  const { sessionId, isNew } = await getOrCreateSessionId();
  const profile = await getSessionProfile(sessionId);

  const cacheKey = `aqi:${lat.toFixed(3)}:${lon.toFixed(3)}`;
  let upstream = getCached<OpenMeteoAirQualityResponse>(cacheKey);

  if (!upstream) {
    try {
      const url = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
      url.searchParams.set('latitude', lat.toFixed(4));
      url.searchParams.set('longitude', lon.toFixed(4));
      url.searchParams.set(
        'current',
        'pm2_5,pm10,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide,ozone,us_aqi'
      );
      url.searchParams.set('hourly', 'pm2_5,pm10,us_aqi');
      url.searchParams.set('past_days', '7');
      url.searchParams.set('forecast_days', '1');
      url.searchParams.set('timezone', 'auto');

      const res = await fetchWithTimeout(url.toString(), { cache: 'no-store' }, 10_000);
      if (!res.ok) {
        return NextResponse.json(
          {
            error:
              'Live air quality data is temporarily unavailable from Open-Meteo. You can retry or load clearly labeled sample demo data.',
          },
          { status: 503 }
        );
      }

      const parsed = (await res.json()) as OpenMeteoAirQualityResponse;
      if (!parsed || typeof parsed !== 'object' || (!parsed.current && !parsed.hourly)) {
        return NextResponse.json(
          {
            error:
              'Received an unexpected response from the live air quality service. You can retry or load clearly labeled sample demo data.',
          },
          { status: 502 }
        );
      }

      upstream = parsed;
      setCached(cacheKey, upstream, 10 * 60 * 1000);
    } catch {
      return NextResponse.json(
        {
          error:
            'Could not connect to the live air quality data source. Check your connection or load clearly labeled sample demo data.',
        },
        { status: 503 }
      );
    }
  }

  const snapshot = transformOpenMeteoToSnapshot(upstream, {
    lat,
    lon,
    label,
    scale,
    profile,
  });

  return attachSessionCookie(NextResponse.json(snapshot), sessionId, isNew);
}
