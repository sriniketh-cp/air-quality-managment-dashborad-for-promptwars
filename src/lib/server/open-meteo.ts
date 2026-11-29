import {
  computeIndianNaqi,
  evaluateOutdoorSuitability,
  getAqiCategory,
} from '@/lib/aqi';
import type {
  AqiScale,
  AqiSnapshot,
  HouseholdProfile,
  PollutantReadings,
} from '@/types/breathewise';

export interface OpenMeteoAirQualityResponse {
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

export function transformOpenMeteoToSnapshot(
  upstream: OpenMeteoAirQualityResponse,
  options: {
    lat: number;
    lon: number;
    label: string;
    scale: AqiScale;
    profile?: Partial<HouseholdProfile> | null;
  }
): AqiSnapshot {
  const { lat, lon, label, scale, profile } = options;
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
      entry.maxUs =
        entry.maxUs === null ? Math.round(uAqi) : Math.max(entry.maxUs, Math.round(uAqi));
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

  return {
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
}
