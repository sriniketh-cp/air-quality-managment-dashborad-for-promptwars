import type { ImpactAction } from '@/types/breathewise';

export interface EmissionPreset {
  id: string;
  category: ImpactAction['category'];
  label: string;
  co2AvoidedKg: number;
  tripsAvoided: number;
  energySavedKwh: number;
  assumptionNote: string;
}

// Documented emission factors (conservative India/global averages:
// ~0.18 kg CO2/km for petrol passenger car, ~0.06 kg CO2/km for 2-wheeler,
// ~0.75 kg CO2/kWh for Indian grid electricity)
export const IMPACT_PRESETS: EmissionPreset[] = [
  {
    id: 'metro_instead_of_car',
    category: 'commute',
    label: 'Took Metro / Bus instead of solo car (10 km round trip)',
    co2AvoidedKg: 1.4,
    tripsAvoided: 1,
    energySavedKwh: 0,
    assumptionNote: 'Assumes 10 km solo petrol car (~0.18 kg CO2/km) vs urban rail/bus (~0.04 kg CO2/pkm).',
  },
  {
    id: 'walk_cycle_errand',
    category: 'commute',
    label: 'Walked or cycled for local errand (3 km)',
    co2AvoidedKg: 0.54,
    tripsAvoided: 1,
    energySavedKwh: 0,
    assumptionNote: 'Assumes 3 km short petrol vehicle trip replaced by zero-tailpipe walking/cycling.',
  },
  {
    id: 'carpool_commute',
    category: 'commute',
    label: 'Shared carpool commute with 2+ colleagues',
    co2AvoidedKg: 1.2,
    tripsAvoided: 1,
    energySavedKwh: 0,
    assumptionNote: 'Splits a ~10 km petrol car commute across 3 riders instead of 1 solo driver.',
  },
  {
    id: 'combined_errands',
    category: 'errands',
    label: 'Combined multiple grocery/bank errands into 1 trip',
    co2AvoidedKg: 0.72,
    tripsAvoided: 1,
    energySavedKwh: 0,
    assumptionNote: 'Avoids 1 cold-start 4 km vehicle trip (~0.18 kg CO2/km).',
  },
  {
    id: 'energy_ac_24',
    category: 'energy',
    label: 'Set AC to 24°C–26°C / switched off standby appliances',
    co2AvoidedKg: 1.5,
    tripsAvoided: 0,
    energySavedKwh: 2.0,
    assumptionNote: 'Saves ~2 kWh/day; Indian grid emission factor ~0.75 kg CO2/kWh.',
  },
  {
    id: 'no_waste_burning',
    category: 'waste',
    label: 'Segregated dry/garden waste (zero open burning)',
    co2AvoidedKg: 1.1,
    tripsAvoided: 0,
    energySavedKwh: 0,
    assumptionNote: 'Prevents toxic PM2.5/black carbon smoke from ~1 kg dry leaf/waste burning.',
  },
  {
    id: 'smoke_free_indoor',
    category: 'indoor',
    label: 'Kept home smoke-free (skipped incense/dhoop & used exhaust)',
    co2AvoidedKg: 0.25,
    tripsAvoided: 0,
    energySavedKwh: 0,
    assumptionNote: 'Significantly lowers indoor PM2.5 spikes; small direct CO2 equivalent.',
  },
];

export interface ImpactSummary {
  totalCo2AvoidedKg: number;
  totalTripsAvoided: number;
  totalEnergySavedKwh: number;
  completedActionsCount: number;
  householdEstimatedMonthlyKg: number;
  disclaimer: string;
}

export interface CategoryImpactTotal {
  category: ImpactAction['category'];
  label: string;
  kg: number;
}

const CATEGORY_LABELS: Array<{ category: ImpactAction['category']; label: string }> = [
  { category: 'commute', label: 'Commute' },
  { category: 'errands', label: 'Errands' },
  { category: 'energy', label: 'Energy' },
  { category: 'waste', label: 'Waste' },
  { category: 'indoor', label: 'Indoor' },
];

export function computeCategoryTotals(actions: ImpactAction[]): CategoryImpactTotal[] {
  const sums = new Map<ImpactAction['category'], number>();
  for (const action of actions) {
    sums.set(action.category, (sums.get(action.category) ?? 0) + action.co2AvoidedKg);
  }
  return CATEGORY_LABELS.map(({ category, label }) => ({
    category,
    label,
    kg: Math.round((sums.get(category) ?? 0) * 100) / 100,
  }));
}

export function summarizeImpact(
  actions: ImpactAction[],
  householdSize: number = 1
): ImpactSummary {
  const totalCo2AvoidedKg =
    Math.round(actions.reduce((sum, a) => sum + a.co2AvoidedKg, 0) * 100) / 100;
  const totalTripsAvoided = actions.reduce((sum, a) => sum + a.tripsAvoided, 0);
  const totalEnergySavedKwh =
    Math.round(actions.reduce((sum, a) => sum + a.energySavedKwh, 0) * 100) / 100;

  // Transparent household projection if daily habits continue
  const activeDays = Math.max(1, new Set(actions.map((a) => a.timestamp.slice(0, 10))).size);
  const dailyRate = totalCo2AvoidedKg / activeDays;
  const householdEstimatedMonthlyKg =
    Math.round(dailyRate * 30 * Math.max(1, Math.min(householdSize, 6) * 0.65) * 10) / 10;

  return {
    totalCo2AvoidedKg,
    totalTripsAvoided,
    totalEnergySavedKwh,
    completedActionsCount: actions.length,
    householdEstimatedMonthlyKg,
    disclaimer:
      'These figures are estimated CO2 and trip reductions calculated from documented average emission factors. Individual actions contribute to collective clean-air habits, but they do not directly cause a measurable change in city-wide AQI on their own.',
  };
}
