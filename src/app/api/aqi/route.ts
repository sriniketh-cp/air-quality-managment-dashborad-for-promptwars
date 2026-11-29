import { NextRequest, NextResponse } from 'next/server';
import {
  computeIndianNaqi,
  evaluateOutdoorSuitability,
  getAqiCategory,
} from '@/lib/aqi';
import { getCached, setCached } from '@/lib/server/cache';
import { attachSessionCookie, fetchWithTimeout } from '@/lib/server/http';
import { getOrCreateSessionId, getSessionProfile } from '@/lib/server/store';
import { sanitizeText } from '@/lib/server/validation';
import type { AqiScale, AqiSnapshot, PollutantReadings } from '@/types/breathewise';

interface OpenMeteoAirQualityResponse {
  latitude: number;
  longitude: number;
  timezone: string;
  current?: {
    time: string;
    pm2_5?: number | null;
    pm10?: number | null;
    nitrogen_dioxide?: number | null;
    sulphur_dioxide?: number | null;
    carbon_monoxide?: number | null;
    ozone?: number | null;
    us_aqi?: number | null;
  };
  hourly?: {
    time: string[];
    pm2_5?: Array<number | null>;
    pm10?: Array<number | null>;
    us_aqi?: Array<number | null>;
  };
}

function roundOrNull(val: number | null | undefined): number | null {
  if (val === null || val === undefined || !Number.isFinite(val)) return null;
  return Math.round(val * 10) / 10;
}

export async function GET(req: NextRequest) {
  const latStr = req.nextUrl.searchParams.get('lat');
  const lonStr = req.nextUrl.searchParams.get('lon');
  const label =
    sanitizeText(req.nextUrl.searchParams.get('label'), 120) || 'Selected Location';
  const scaleParam = req.nextUrl.searchParams.get('scale');
  const scale: AqiScale = scaleParam === 'US_EPA' ? 'US_EPA' : 'IN_NAQI';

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

  const current = upstream.current;
  const pollutants: PollutantReadings = {
    pm25: roundOrNull(current?.pm2_5),
    pm10: roundOrNull(current?.pm10),
    no2: roundOrNull(current?.nitrogen_dioxide),
    so2: roundOrNull(current?.sulphur_dioxide),
    co: roundOrNull(current?.carbon_monoxide),
    o3: roundOrNull(current?.ozone),
  };

  const { naqi, dominantPollutant } = computeIndianNaqi(pollutants);
  const usAqi = roundOrNull(current?.us_aqi);
  const indexValue = scale === 'IN_NAQI' ? naqi : usAqi !== null ? Math.round(usAqi) : null;

  const times = Array.isArray(upstream.hourly?.time) ? upstream.hourly.time : [];
  const pm25Series = Array.isArray(upstream.hourly?.pm2_5) ? upstream.hourly.pm2_5 : [];
  const pm10Series = Array.isArray(upstream.hourly?.pm10) ? upstream.hourly.pm10 : [];
  const usAqiSeries = Array.isArray(upstream.hourly?.us_aqi) ? upstream.hourly.us_aqi : [];

  const currentIsoHour = (current?.time ?? new Date().toISOString()).slice(0, 13);
  let endIdx = times.findIndex((t) => t.startsWith(currentIsoHour));
  if (endIdx < 0) endIdx = Math.max(0, times.length - 1);

  const start24 = Math.max(0, endIdx - 23);
  const hourly24h = times.slice(start24, endIdx + 1).map((t, offset) => {
    const idx = start24 + offset;
    const pm25Val = roundOrNull(pm25Series[idx]);
    const pm10Val = roundOrNull(pm10Series[idx]);
    const usVal = roundOrNull(usAqiSeries[idx]);
    const inVal = computeIndianNaqi({
      pm25: pm25Val,
      pm10: pm10Val,
      no2: null,
      so2: null,
      co: null,
      o3: null,
    }).naqi;
    return {
      time: t,
      pm25: pm25Val,
      pm10: pm10Val,
      usAqi: usVal !== null ? Math.round(usVal) : null,
      inNaqi: inVal,
    };
  });

  const dailyMap = new Map<
    string,
    { pm25Sum: number; pm25Count: number; maxIn: number | null; maxUs: number | null }
  >();
  for (let i = 0; i <= endIdx; i++) {
    const date = (times[i] ?? '').slice(0, 10);
    if (!date) continue;
    const entry = dailyMap.get(date) ?? {
      pm25Sum: 0,
      pm25Count: 0,
      maxIn: null,
      maxUs: null,
    };
    const p25 = pm25Series[i];
    const p10 = pm10Series[i];
    const uAqi = usAqiSeries[i];
    if (p25 !== null && p25 !== undefined && Number.isFinite(p25)) {
      entry.pm25Sum += p25;
      entry.pm25Count += 1;
    }
    const hourIn = computeIndianNaqi({
      pm25: roundOrNull(p25),
      pm10: roundOrNull(p10),
      no2: null,
      so2: null,
      co: null,
      o3: null,
    }).naqi;
    if (hourIn !== null) {
      entry.maxIn = entry.maxIn === null ? hourIn : Math.max(entry.maxIn, hourIn);
    }
    if (uAqi !== null && uAqi !== undefined && Number.isFinite(uAqi)) {
      entry.maxUs = entry.maxUs === null ? Math.round(uAqi) : Math.max(entry.maxUs, Math.round(uAqi));
    }
    dailyMap.set(date, entry);
  }

  const daily7d = Array.from(dailyMap.entries())
    .slice(-7)
    .map(([date, d]) => ({
      date,
      avgPm25: d.pm25Count > 0 ? Math.round((d.pm25Sum / d.pm25Count) * 10) / 10 : null,
      maxInNaqi: d.maxIn,
      maxUsAqi: d.maxUs,
    }));

  const snapshot: AqiSnapshot = {
    locationLabel: label,
    latitude: upstream.latitude ?? lat,
    longitude: upstream.longitude ?? lon,
    source: 'Open-Meteo Air Quality API (Copernicus CAMS / Regional Models)',
    isDemo: false,
    timestamp: current?.time ?? new Date().toISOString(),
    timezone: upstream.timezone ?? 'UTC',
    scaleUsed: scale,
    indexValue,
    usAqi: usAqi !== null ? Math.round(usAqi) : null,
    inNaqi: naqi,
    dominantPollutant,
    category: getAqiCategory(indexValue, scale),
    pollutants,
    hourly24h,
    daily7d,
    outdoorSuitability: evaluateOutdoorSuitability(indexValue, scale, profile ?? undefined),
  };

  return attachSessionCookie(NextResponse.json(snapshot), sessionId, isNew);
}
