import type {
  AqiScale,
  AqiSnapshot,
  BudgetTier,
  CommuteMode,
  CookingFuel,
  HouseholdProfile,
  VentilationCondition,
} from '@/types/breathewise';

const COMMUTE_MODES = new Set<CommuteMode>([
  'car',
  'two_wheeler',
  'public_transit',
  'walk_cycle',
  'carpool',
  'wfh',
]);

const COOKING_FUELS = new Set<CookingFuel>([
  'lpg',
  'induction_electric',
  'piped_gas',
  'biomass_wood',
  'mixed',
]);

const VENTILATION_CONDITIONS = new Set<VentilationCondition>([
  'cross_ventilation',
  'exhaust_fan',
  'limited_windows',
  'ac_sealed',
]);

const BUDGET_TIERS = new Set<BudgetTier>(['zero_low', 'moderate', 'flexible']);

export function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function clampNumber(
  val: unknown,
  min: number,
  max: number,
  fallback: number
): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function validateProfilePayload(
  body: Record<string, unknown>
): { ok: true; profile: HouseholdProfile } | { ok: false; error: string } {
  const city = sanitizeText(body.city, 80);
  if (city.length < 2) {
    return {
      ok: false,
      error: 'Please provide a valid city name (at least 2 characters).',
    };
  }

  const lat = Number(body.latitude);
  const lon = Number(body.longitude);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    return {
      ok: false,
      error: 'Valid location coordinates are required.',
    };
  }

  const householdSize = Math.round(clampNumber(body.householdSize, 1, 20, 2));
  const outdoorMinutesPerDay = Math.round(
    clampNumber(body.outdoorMinutesPerDay, 0, 720, 45)
  );
  const monthlyBudgetInr = Math.round(
    clampNumber(body.monthlyBudgetInr, 0, 500_000, 0)
  );

  const aqiScalePreference: AqiScale =
    body.aqiScalePreference === 'US_EPA' ? 'US_EPA' : 'IN_NAQI';
  const commuteMode: CommuteMode = COMMUTE_MODES.has(body.commuteMode as CommuteMode)
    ? (body.commuteMode as CommuteMode)
    : 'public_transit';
  const cookingFuel: CookingFuel = COOKING_FUELS.has(body.cookingFuel as CookingFuel)
    ? (body.cookingFuel as CookingFuel)
    : 'lpg';
  const ventilationCondition: VentilationCondition = VENTILATION_CONDITIONS.has(
    body.ventilationCondition as VentilationCondition
  )
    ? (body.ventilationCondition as VentilationCondition)
    : 'cross_ventilation';
  const budgetTier: BudgetTier = BUDGET_TIERS.has(body.budgetTier as BudgetTier)
    ? (body.budgetTier as BudgetTier)
    : monthlyBudgetInr <= 500
      ? 'zero_low'
      : monthlyBudgetInr <= 4000
        ? 'moderate'
        : 'flexible';

  const lifestylePreferences = Array.isArray(body.lifestylePreferences)
    ? body.lifestylePreferences
        .map((item) => sanitizeText(item, 40))
        .filter(Boolean)
        .slice(0, 8)
    : [];

  return {
    ok: true,
    profile: {
      city,
      locality: sanitizeText(body.locality, 80),
      country: sanitizeText(body.country, 60) || 'India',
      latitude: lat,
      longitude: lon,
      aqiScalePreference,
      householdSize,
      hasChildren: Boolean(body.hasChildren),
      hasElderly: Boolean(body.hasElderly),
      commuteMode,
      outdoorMinutesPerDay,
      cookingFuel,
      ventilationCondition,
      hasAirPurifier: Boolean(body.hasAirPurifier),
      monthlyBudgetInr,
      budgetTier,
      lifestylePreferences,
      onboardingCompleted: true,
      updatedAt: new Date().toISOString(),
    },
  };
}

export function sanitizePartialProfile(
  raw: unknown
): Partial<HouseholdProfile> | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const city = sanitizeText(obj.city, 80);
  if (!city) return null;

  return {
    city,
    locality: sanitizeText(obj.locality, 80),
    country: sanitizeText(obj.country, 60),
    householdSize: Math.round(clampNumber(obj.householdSize, 1, 20, 2)),
    hasChildren: Boolean(obj.hasChildren),
    hasElderly: Boolean(obj.hasElderly),
    commuteMode: COMMUTE_MODES.has(obj.commuteMode as CommuteMode)
      ? (obj.commuteMode as CommuteMode)
      : undefined,
    outdoorMinutesPerDay: Math.round(
      clampNumber(obj.outdoorMinutesPerDay, 0, 720, 45)
    ),
    cookingFuel: COOKING_FUELS.has(obj.cookingFuel as CookingFuel)
      ? (obj.cookingFuel as CookingFuel)
      : undefined,
    ventilationCondition: VENTILATION_CONDITIONS.has(
      obj.ventilationCondition as VentilationCondition
    )
      ? (obj.ventilationCondition as VentilationCondition)
      : undefined,
    hasAirPurifier: Boolean(obj.hasAirPurifier),
    monthlyBudgetInr: Math.round(clampNumber(obj.monthlyBudgetInr, 0, 500_000, 0)),
    budgetTier: BUDGET_TIERS.has(obj.budgetTier as BudgetTier)
      ? (obj.budgetTier as BudgetTier)
      : 'zero_low',
    lifestylePreferences: Array.isArray(obj.lifestylePreferences)
      ? obj.lifestylePreferences
          .map((item) => sanitizeText(item, 40))
          .filter(Boolean)
          .slice(0, 8)
      : [],
  };
}

function safeMetric(val: unknown): number | null {
  if (val === null || val === undefined) return null;
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0 || n > 10_000) return null;
  return Math.round(n * 10) / 10;
}

export function sanitizeAqiContext(raw: unknown): Partial<AqiSnapshot> | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const pollutantsRaw =
    obj.pollutants && typeof obj.pollutants === 'object'
      ? (obj.pollutants as Record<string, unknown>)
      : {};
  const categoryRaw =
    obj.category && typeof obj.category === 'object'
      ? (obj.category as Record<string, unknown>)
      : {};

  return {
    locationLabel: sanitizeText(obj.locationLabel, 120) || 'Selected Location',
    source: sanitizeText(obj.source, 100) || 'Air Quality API',
    isDemo: Boolean(obj.isDemo),
    timestamp: sanitizeText(obj.timestamp, 40),
    scaleUsed: obj.scaleUsed === 'US_EPA' ? 'US_EPA' : 'IN_NAQI',
    indexValue:
      obj.indexValue !== null && obj.indexValue !== undefined
        ? Math.round(clampNumber(obj.indexValue, 0, 1000, 0))
        : null,
    category: {
      level: 'moderate',
      label: sanitizeText(categoryRaw.label, 40) || 'Unknown',
      scaleName: sanitizeText(categoryRaw.scaleName, 40) || 'AQI',
      rangeText: '',
      shortAdvice: '',
      badgeText: '',
      colorHex: '',
      bgClass: '',
      textClass: '',
      borderClass: '',
    },
    pollutants: {
      pm25: safeMetric(pollutantsRaw.pm25),
      pm10: safeMetric(pollutantsRaw.pm10),
      no2: safeMetric(pollutantsRaw.no2),
      so2: safeMetric(pollutantsRaw.so2),
      co: safeMetric(pollutantsRaw.co),
      o3: safeMetric(pollutantsRaw.o3),
    },
  };
}
