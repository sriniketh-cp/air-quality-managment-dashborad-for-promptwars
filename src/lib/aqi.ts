import type {
  AqiCategoryInfo,
  AqiCategoryLevel,
  AqiScale,
  AqiSnapshot,
  HouseholdProfile,
  PollutantReadings,
} from '@/types/breathewise';

interface Breakpoint {
  cLow: number;
  cHigh: number;
  iLow: number;
  iHigh: number;
}

// Official India CPCB National Air Quality Index (NAQI) 24-hr / 8-hr / 1-hr breakpoints
const CPCB_PM25_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 30, iLow: 0, iHigh: 50 },
  { cLow: 30.01, cHigh: 60, iLow: 51, iHigh: 100 },
  { cLow: 60.01, cHigh: 90, iLow: 101, iHigh: 200 },
  { cLow: 90.01, cHigh: 120, iLow: 201, iHigh: 300 },
  { cLow: 120.01, cHigh: 250, iLow: 301, iHigh: 400 },
  { cLow: 250.01, cHigh: 500, iLow: 401, iHigh: 500 },
];

const CPCB_PM10_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
  { cLow: 50.01, cHigh: 100, iLow: 51, iHigh: 100 },
  { cLow: 100.01, cHigh: 250, iLow: 101, iHigh: 200 },
  { cLow: 250.01, cHigh: 350, iLow: 201, iHigh: 300 },
  { cLow: 350.01, cHigh: 430, iLow: 301, iHigh: 400 },
  { cLow: 430.01, cHigh: 600, iLow: 401, iHigh: 500 },
];

const CPCB_NO2_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
  { cLow: 40.01, cHigh: 80, iLow: 51, iHigh: 100 },
  { cLow: 80.01, cHigh: 180, iLow: 101, iHigh: 200 },
  { cLow: 180.01, cHigh: 280, iLow: 201, iHigh: 300 },
  { cLow: 280.01, cHigh: 400, iLow: 301, iHigh: 400 },
  { cLow: 400.01, cHigh: 800, iLow: 401, iHigh: 500 },
];

const CPCB_SO2_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
  { cLow: 40.01, cHigh: 80, iLow: 51, iHigh: 100 },
  { cLow: 80.01, cHigh: 380, iLow: 101, iHigh: 200 },
  { cLow: 380.01, cHigh: 800, iLow: 201, iHigh: 300 },
  { cLow: 800.01, cHigh: 1600, iLow: 301, iHigh: 400 },
  { cLow: 1600.01, cHigh: 2400, iLow: 401, iHigh: 500 },
];

// CO in mg/m3 (Open-Meteo returns µg/m³, so divide by 1000 before calling)
const CPCB_CO_MG_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 1.0, iLow: 0, iHigh: 50 },
  { cLow: 1.01, cHigh: 2.0, iLow: 51, iHigh: 100 },
  { cLow: 2.01, cHigh: 10.0, iLow: 101, iHigh: 200 },
  { cLow: 10.01, cHigh: 17.0, iLow: 201, iHigh: 300 },
  { cLow: 17.01, cHigh: 34.0, iLow: 301, iHigh: 400 },
  { cLow: 34.01, cHigh: 50.0, iLow: 401, iHigh: 500 },
];

const CPCB_O3_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
  { cLow: 50.01, cHigh: 100, iLow: 51, iHigh: 100 },
  { cLow: 100.01, cHigh: 168, iLow: 101, iHigh: 200 },
  { cLow: 168.01, cHigh: 208, iLow: 201, iHigh: 300 },
  { cLow: 208.01, cHigh: 748, iLow: 301, iHigh: 400 },
  { cLow: 748.01, cHigh: 1000, iLow: 401, iHigh: 500 },
];

function computeSubIndex(value: number | null, table: Breakpoint[]): number | null {
  if (value === null || Number.isNaN(value) || value < 0) return null;
  for (const bp of table) {
    if (value <= bp.cHigh) {
      const ratio = (value - bp.cLow) / Math.max(0.0001, bp.cHigh - bp.cLow);
      return Math.round(bp.iLow + ratio * (bp.iHigh - bp.iLow));
    }
  }
  return 500;
}

export function computeIndianNaqi(pollutants: PollutantReadings): {
  naqi: number | null;
  dominantPollutant: string | null;
} {
  const subIndices: Array<{ name: string; value: number | null }> = [
    { name: 'PM2.5', value: computeSubIndex(pollutants.pm25, CPCB_PM25_BREAKPOINTS) },
    { name: 'PM10', value: computeSubIndex(pollutants.pm10, CPCB_PM10_BREAKPOINTS) },
    { name: 'NO2', value: computeSubIndex(pollutants.no2, CPCB_NO2_BREAKPOINTS) },
    { name: 'SO2', value: computeSubIndex(pollutants.so2, CPCB_SO2_BREAKPOINTS) },
    {
      name: 'CO',
      value: computeSubIndex(
        pollutants.co !== null ? pollutants.co / 1000 : null,
        CPCB_CO_MG_BREAKPOINTS
      ),
    },
    { name: 'O3', value: computeSubIndex(pollutants.o3, CPCB_O3_BREAKPOINTS) },
  ];

  const valid = subIndices.filter(
    (item): item is { name: string; value: number } => item.value !== null
  );
  if (valid.length === 0) {
    return { naqi: null, dominantPollutant: null };
  }

  let maxItem = valid[0];
  for (const item of valid) {
    if (item.value > maxItem.value) {
      maxItem = item;
    }
  }
  return { naqi: maxItem.value, dominantPollutant: maxItem.name };
}

export function getAqiCategory(value: number | null, scale: AqiScale): AqiCategoryInfo {
  const scaleName = scale === 'IN_NAQI' ? 'India CPCB NAQI (0–500)' : 'US EPA AQI (0–500)';

  if (value === null || Number.isNaN(value)) {
    return {
      level: 'moderate',
      label: 'Unavailable',
      scaleName,
      rangeText: 'N/A',
      shortAdvice: 'Live AQI reading is currently unavailable.',
      badgeText: 'NO DATA',
      colorHex: '#64748b',
      bgClass: 'bg-slate-100',
      textClass: 'text-slate-800',
      borderClass: 'border-slate-300',
    };
  }

  if (scale === 'IN_NAQI') {
    const levels: Array<{
      max: number;
      level: AqiCategoryLevel;
      label: string;
      rangeText: string;
      shortAdvice: string;
      badgeText: string;
      colorHex: string;
      bgClass: string;
      textClass: string;
      borderClass: string;
    }> = [
      {
        max: 50,
        level: 'good',
        label: 'Good',
        rangeText: '0–50',
        shortAdvice: 'Minimal impact. Ideal for outdoor activities and natural ventilation.',
        badgeText: 'LEVEL 1 • GOOD',
        colorHex: '#15803d',
        bgClass: 'bg-emerald-50',
        textClass: 'text-emerald-900',
        borderClass: 'border-emerald-300',
      },
      {
        max: 100,
        level: 'satisfactory',
        label: 'Satisfactory',
        rangeText: '51–100',
        shortAdvice: 'Minor breathing discomfort to sensitive people.',
        badgeText: 'LEVEL 2 • SATISFACTORY',
        colorHex: '#0f766e',
        bgClass: 'bg-teal-50',
        textClass: 'text-teal-900',
        borderClass: 'border-teal-300',
      },
      {
        max: 200,
        level: 'moderate',
        label: 'Moderate',
        rangeText: '101–200',
        shortAdvice:
          'Breathing discomfort to people with lung/heart disease, children, and older adults.',
        badgeText: 'LEVEL 3 • MODERATE',
        colorHex: '#b45309',
        bgClass: 'bg-amber-50',
        textClass: 'text-amber-950',
        borderClass: 'border-amber-400',
      },
      {
        max: 300,
        level: 'poor',
        label: 'Poor',
        rangeText: '201–300',
        shortAdvice: 'Breathing discomfort on prolonged exposure. Shift intense exercise indoors.',
        badgeText: 'LEVEL 4 • POOR',
        colorHex: '#c2410c',
        bgClass: 'bg-orange-50',
        textClass: 'text-orange-950',
        borderClass: 'border-orange-400',
      },
      {
        max: 400,
        level: 'very_poor',
        label: 'Very Poor',
        rangeText: '301–400',
        shortAdvice:
          'Respiratory illness risk on prolonged exposure. Keep windows shut during peak smog.',
        badgeText: 'LEVEL 5 • VERY POOR',
        colorHex: '#b91c1c',
        bgClass: 'bg-rose-50',
        textClass: 'text-rose-950',
        borderClass: 'border-rose-400',
      },
      {
        max: Infinity,
        level: 'severe',
        label: 'Severe',
        rangeText: '401–500+',
        shortAdvice:
          'Affects healthy people and seriously impacts those with existing conditions. Avoid outdoor exertion.',
        badgeText: 'LEVEL 6 • SEVERE ALERT',
        colorHex: '#7f1d1d',
        bgClass: 'bg-red-100',
        textClass: 'text-red-950',
        borderClass: 'border-red-500',
      },
    ];

    const match = levels.find((item) => value <= item.max) ?? levels[levels.length - 1];
    return { ...match, scaleName };
  }

  // US EPA AQI
  const usLevels: Array<{
    max: number;
    level: AqiCategoryLevel;
    label: string;
    rangeText: string;
    shortAdvice: string;
    badgeText: string;
    colorHex: string;
    bgClass: string;
    textClass: string;
    borderClass: string;
  }> = [
    {
      max: 50,
      level: 'good',
      label: 'Good',
      rangeText: '0–50',
      shortAdvice: 'Air quality is satisfactory and poses little or no risk.',
      badgeText: 'LEVEL 1 • GOOD',
      colorHex: '#15803d',
      bgClass: 'bg-emerald-50',
      textClass: 'text-emerald-900',
      borderClass: 'border-emerald-300',
    },
    {
      max: 100,
      level: 'satisfactory',
      label: 'Moderate',
      rangeText: '51–100',
      shortAdvice: 'Acceptable; unusually sensitive individuals should monitor symptoms.',
      badgeText: 'LEVEL 2 • MODERATE',
      colorHex: '#b45309',
      bgClass: 'bg-amber-50',
      textClass: 'text-amber-950',
      borderClass: 'border-amber-400',
    },
    {
      max: 150,
      level: 'moderate',
      label: 'Unhealthy for Sensitive Groups',
      rangeText: '101–150',
      shortAdvice: 'Children, elderly, and people with respiratory conditions should limit exertion.',
      badgeText: 'LEVEL 3 • SENSITIVE',
      colorHex: '#c2410c',
      bgClass: 'bg-orange-50',
      textClass: 'text-orange-950',
      borderClass: 'border-orange-400',
    },
    {
      max: 200,
      level: 'poor',
      label: 'Unhealthy',
      rangeText: '151–200',
      shortAdvice: 'Everyone may begin to experience health effects; reduce prolonged outdoor exertion.',
      badgeText: 'LEVEL 4 • UNHEALTHY',
      colorHex: '#b91c1c',
      bgClass: 'bg-rose-50',
      textClass: 'text-rose-950',
      borderClass: 'border-rose-400',
    },
    {
      max: 300,
      level: 'very_poor',
      label: 'Very Unhealthy',
      rangeText: '201–300',
      shortAdvice: 'Health alert: everyone may experience more serious health effects.',
      badgeText: 'LEVEL 5 • VERY UNHEALTHY',
      colorHex: '#991b1b',
      bgClass: 'bg-red-100',
      textClass: 'text-red-950',
      borderClass: 'border-red-500',
    },
    {
      max: Infinity,
      level: 'severe',
      label: 'Hazardous',
      rangeText: '301–500+',
      shortAdvice: 'Health warning of emergency conditions. Stay indoors with filtered air.',
      badgeText: 'LEVEL 6 • HAZARDOUS',
      colorHex: '#7f1d1d',
      bgClass: 'bg-red-100',
      textClass: 'text-red-950',
      borderClass: 'border-red-600',
    },
  ];

  const match = usLevels.find((item) => value <= item.max) ?? usLevels[usLevels.length - 1];
  return { ...match, scaleName };
}

export function evaluateOutdoorSuitability(
  indexValue: number | null,
  scale: AqiScale,
  profile?: Partial<HouseholdProfile>
): AqiSnapshot['outdoorSuitability'] {
  const hasSensitive = Boolean(profile?.hasChildren || profile?.hasElderly);
  if (indexValue === null) {
    return {
      status: 'Caution',
      summary: 'Live air quality data is unavailable. Check local official advisories before outdoor exercise.',
      sensitiveGroupNote: hasSensitive
        ? 'Extra caution advised for children and elderly family members until live readings load.'
        : 'Monitor local visibility and symptoms.',
    };
  }

  const highThreshold = scale === 'IN_NAQI' ? 300 : 200;
  const poorThreshold = scale === 'IN_NAQI' ? 200 : 150;
  const moderateThreshold = scale === 'IN_NAQI' ? 100 : 100;

  if (indexValue > highThreshold) {
    return {
      status: 'Stay Indoors',
      summary:
        'Avoid outdoor jogging, brisk walks, and prolonged exposure. Keep doors and windows closed during peak smog hours.',
      sensitiveGroupNote: hasSensitive
        ? 'Children and elderly members should remain indoors; use a well-fitted N95/FFP2 mask if outdoor travel is unavoidable.'
        : 'Consider wearing a well-fitted N95/FFP2 mask for essential commutes.',
    };
  }
  if (indexValue > poorThreshold) {
    return {
      status: 'Limit Outdoor',
      summary:
        'Move cardio and exercise indoors. Combine essential errands into one trip and prefer enclosed public transit.',
      sensitiveGroupNote: hasSensitive
        ? 'Children and elderly family members should avoid outdoor play or morning walks.'
        : 'Reduce intense outdoor activity.',
    };
  }
  if (indexValue > moderateThreshold) {
    return {
      status: 'Caution',
      summary:
        'Moderate outdoor activity is acceptable for healthy adults, preferably midday when inversion lifts.',
      sensitiveGroupNote: hasSensitive
        ? 'Limit prolonged outdoor exertion for children and elderly members; watch for coughing or shortness of breath.'
        : 'Take breaks if you notice throat irritation.',
    };
  }
  return {
    status: 'Recommended',
    summary:
      'Good conditions for outdoor walking, cycling, and opening windows for natural cross-ventilation.',
    sensitiveGroupNote: hasSensitive
      ? 'Safe for children and elderly family members to enjoy outdoor time.'
      : 'Great time for low-emission active commuting.',
  };
}

export function createDemoAqiSnapshot(
  scale: AqiScale = 'IN_NAQI',
  profile?: Partial<HouseholdProfile>
): AqiSnapshot {
  const pollutants: PollutantReadings = {
    pm25: 178.4,
    pm10: 294.2,
    no2: 68.5,
    so2: 18.2,
    co: 1650,
    o3: 42.0,
  };
  const { naqi, dominantPollutant } = computeIndianNaqi(pollutants);
  const usAqi = 228;
  const indexValue = scale === 'IN_NAQI' ? naqi : usAqi;
  const now = new Date();

  const hourly24h = Array.from({ length: 24 }, (_, idx) => {
    const t = new Date(now.getTime() - (23 - idx) * 3600 * 1000);
    const wave = Math.sin((idx / 24) * Math.PI * 2) * 35;
    const pm25Val = Math.max(85, Math.round((165 + wave) * 10) / 10);
    const pm10Val = Math.max(140, Math.round((275 + wave * 1.3) * 10) / 10);
    const computed = computeIndianNaqi({
      pm25: pm25Val,
      pm10: pm10Val,
      no2: 60,
      so2: 16,
      co: 1500,
      o3: 38,
    });
    return {
      time: t.toISOString(),
      pm25: pm25Val,
      pm10: pm10Val,
      usAqi: Math.round(pm25Val * 1.25),
      inNaqi: computed.naqi,
    };
  });

  const daily7d = Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(now.getTime() - (6 - idx) * 86400 * 1000);
    const avgPm25 = Math.round(145 + (idx % 3) * 24);
    return {
      date: d.toISOString().slice(0, 10),
      avgPm25,
      maxInNaqi: Math.min(450, Math.round(avgPm25 * 1.95)),
      maxUsAqi: Math.min(350, Math.round(avgPm25 * 1.32)),
    };
  });

  return {
    locationLabel: 'Sample Demo: Rohini, New Delhi, India (Winter Smog Scenario)',
    latitude: 28.7041,
    longitude: 77.1025,
    source: 'SAMPLE DEMO DATA (Not Live Sensor Reading)',
    isDemo: true,
    timestamp: now.toISOString(),
    timezone: 'Asia/Kolkata',
    scaleUsed: scale,
    indexValue,
    usAqi,
    inNaqi: naqi,
    dominantPollutant,
    category: getAqiCategory(indexValue, scale),
    pollutants,
    hourly24h,
    daily7d,
    outdoorSuitability: evaluateOutdoorSuitability(indexValue, scale, profile),
  };
}
