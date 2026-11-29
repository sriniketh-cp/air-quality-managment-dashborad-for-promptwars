export type AqiScale = 'IN_NAQI' | 'US_EPA';

export type AqiCategoryLevel =
  | 'good'
  | 'satisfactory'
  | 'moderate'
  | 'poor'
  | 'very_poor'
  | 'severe';

export type CommuteMode =
  | 'car'
  | 'two_wheeler'
  | 'public_transit'
  | 'walk_cycle'
  | 'carpool'
  | 'wfh';

export type CookingFuel =
  | 'lpg'
  | 'induction_electric'
  | 'piped_gas'
  | 'biomass_wood'
  | 'mixed';

export type VentilationCondition =
  | 'cross_ventilation'
  | 'exhaust_fan'
  | 'limited_windows'
  | 'ac_sealed';

export type BudgetTier = 'zero_low' | 'moderate' | 'flexible';

export interface HouseholdProfile {
  city: string;
  locality: string;
  country: string;
  latitude: number;
  longitude: number;
  aqiScalePreference: AqiScale;
  householdSize: number;
  hasChildren: boolean;
  hasElderly: boolean;
  commuteMode: CommuteMode;
  outdoorMinutesPerDay: number;
  cookingFuel: CookingFuel;
  ventilationCondition: VentilationCondition;
  hasAirPurifier: boolean;
  monthlyBudgetInr: number;
  budgetTier: BudgetTier;
  lifestylePreferences: string[];
  onboardingCompleted: boolean;
  updatedAt: string;
}

export interface PollutantReadings {
  pm25: number | null; // µg/m³
  pm10: number | null; // µg/m³
  no2: number | null; // µg/m³
  so2: number | null; // µg/m³
  co: number | null; // µg/m³ (converted to mg/m³ for IN NAQI)
  o3: number | null; // µg/m³
}

export interface AqiHourlyPoint {
  time: string;
  pm25: number | null;
  pm10: number | null;
  usAqi: number | null;
  inNaqi: number | null;
}

export interface AqiCategoryInfo {
  level: AqiCategoryLevel;
  label: string;
  scaleName: string;
  rangeText: string;
  shortAdvice: string;
  badgeText: string;
  colorHex: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
}

export interface AqiSnapshot {
  locationLabel: string;
  latitude: number;
  longitude: number;
  source: string;
  isDemo: boolean;
  timestamp: string;
  timezone: string;
  scaleUsed: AqiScale;
  indexValue: number | null;
  usAqi: number | null;
  inNaqi: number | null;
  dominantPollutant: string | null;
  category: AqiCategoryInfo;
  pollutants: PollutantReadings;
  hourly24h: AqiHourlyPoint[];
  daily7d: Array<{
    date: string;
    avgPm25: number | null;
    maxInNaqi: number | null;
    maxUsAqi: number | null;
  }>;
  outdoorSuitability: {
    status: 'Recommended' | 'Caution' | 'Limit Outdoor' | 'Stay Indoors';
    summary: string;
    sensitiveGroupNote: string;
  };
}

export interface GeoLocationResult {
  id: number;
  name: string;
  admin1?: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

export interface AiStructuredAnswer {
  situationAssessment: string;
  recommendedActions: string[];
  implementationSteps: string[];
  estimatedImpact: string;
  reasoning: string;
  medicalDisclaimer: string;
  modelUsed: string;
  cached: boolean;
}

export interface RoutineItem {
  id: string;
  timeSlot: string;
  category:
    | 'Morning'
    | 'Exercise'
    | 'Commute'
    | 'Errands'
    | 'Cleaning'
    | 'Cooking'
    | 'Evening'
    | 'Nighttime';
  title: string;
  action: string;
  whyItMatters: string;
  alternative: string;
  completed: boolean;
}

export interface DailyRoutinePlan {
  generatedAt: string;
  locationLabel: string;
  aqiSummary: string;
  source: 'gemini' | 'unavailable';
  unavailableReason?: string;
  items: RoutineItem[];
}

export interface ImpactAction {
  id: string;
  category: 'commute' | 'errands' | 'energy' | 'indoor' | 'waste';
  label: string;
  co2AvoidedKg: number;
  tripsAvoided: number;
  energySavedKwh: number;
  timestamp: string;
}

export interface CommunityChallenge {
  id: string;
  title: string;
  description: string;
  category: string;
  durationDays: number;
  targetActions: number;
  participantsCount: number;
  communityCompletions: number;
  userJoined: boolean;
  userProgress: number;
}

export interface SmartNotification {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  message: string;
  timestamp: string;
  basis: string;
}
