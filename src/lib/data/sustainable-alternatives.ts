import type { CommuteMode, HouseholdProfile } from '@/types/breathewise';

export interface SustainableAlternative {
  id: string;
  currentHabit: string;
  sustainableSwap: string;
  category: 'Commute' | 'Errands' | 'Energy' | 'Waste' | 'Consumption';
  relevantCommuteModes?: CommuteMode[];
  budgetFit: 'Free / Saves Money' | 'Low Cost' | 'Moderate Investment';
  estimatedCo2Avoided: string;
  emissionFactorNote: string;
  practicalTip: string;
}

export const SUSTAINABLE_ALTERNATIVES: SustainableAlternative[] = [
  {
    id: 'swap-metro-bus',
    currentHabit: 'Solo Petrol/Diesel Car or Two-Wheeler Commute',
    sustainableSwap: 'Metro Rail, City Bus, or Shared Feeder Auto',
    category: 'Commute',
    relevantCommuteModes: ['car', 'two_wheeler'],
    budgetFit: 'Free / Saves Money',
    estimatedCo2Avoided: '~1.4 kg CO2 per 10 km round trip vs solo car',
    emissionFactorNote:
      'Based on ~0.18 kg CO2/km for an average petrol car vs ~0.04 kg CO2/passenger-km for urban metro/bus.',
    practicalTip:
      'Use a transit smart card and wear a well-fitted N95 mask on open platforms during winter smog.',
  },
  {
    id: 'swap-carpool',
    currentHabit: 'Individual Office or School Drop-off Trips',
    sustainableSwap: 'Neighborhood or Office Carpooling (3+ Riders)',
    category: 'Commute',
    relevantCommuteModes: ['car'],
    budgetFit: 'Free / Saves Money',
    estimatedCo2Avoided: '~1.2 kg CO2 per 10 km commute shared across 3 riders',
    emissionFactorNote:
      'Splits single-occupancy vehicle tailpipe emissions and reduces peak-hour road idling.',
    practicalTip:
      'Coordinate with 2 neighbors in your RWA/apartment group for alternating school or tech-park runs.',
  },
  {
    id: 'swap-combine-errands',
    currentHabit: 'Multiple Short Daily Trips for Groceries & Parcels',
    sustainableSwap: 'Batch Errands into One Planned Trip or Walkable Local Market',
    category: 'Errands',
    budgetFit: 'Free / Saves Money',
    estimatedCo2Avoided: '~0.54–0.72 kg CO2 per avoided 3–4 km vehicle trip',
    emissionFactorNote:
      'Cold-start short trips emit disproportionately more NOx and hydrocarbons per km.',
    practicalTip:
      'Keep a shared family grocery list and combine pharmacy, dairy, and vegetable runs into one evening loop.',
  },
  {
    id: 'swap-active-low-aqi',
    currentHabit: 'Short <2 km Motorized Trips in Good/Satisfactory AQI',
    sustainableSwap: 'Walking or Cycling (Only When Local AQI ≤ 150)',
    category: 'Commute',
    relevantCommuteModes: ['car', 'two_wheeler', 'public_transit'],
    budgetFit: 'Free / Saves Money',
    estimatedCo2Avoided: '~0.36 kg CO2 per 2 km petrol car trip avoided',
    emissionFactorNote:
      'Zero tailpipe emissions; avoid heavy cycling outdoors when PM2.5 is Poor/Severe to protect lungs.',
    practicalTip:
      'Check the BreatheWise Outdoor Suitability indicator before choosing an active commute.',
  },
  {
    id: 'swap-energy-efficiency',
    currentHabit: 'High Standby Power, Halogen Bulbs, & Over-Cooling/Heating',
    sustainableSwap: 'LED Lighting, 24°C–26°C AC Setpoint, & Smart Power Strips',
    category: 'Energy',
    budgetFit: 'Low Cost',
    estimatedCo2Avoided: '~1.5 kg CO2 per 2 kWh saved daily',
    emissionFactorNote:
      'Using India grid average ~0.75 kg CO2/kWh. Lowering peak electricity demand also reduces regional coal/diesel generator load.',
    practicalTip:
      'Switch off geysers, set-top boxes, and microwave standby switches at night.',
  },
  {
    id: 'swap-waste-segregation',
    currentHabit: 'Mixed Waste Disposal or Leaf/Trash Burning',
    sustainableSwap: 'Strict Wet/Dry Segregation & Community Composting',
    category: 'Waste',
    budgetFit: 'Free / Saves Money',
    estimatedCo2Avoided: '~1.1 kg CO2e + toxic black carbon avoided per kg dry waste not burned',
    emissionFactorNote:
      'Open burning of dry leaves, plastics, and trash is a major hyper-local winter PM2.5 and dioxin source.',
    practicalTip:
      'Ask your RWA/apartment security not to burn winter garden leaves—use a corner compost pit instead.',
  },
  {
    id: 'swap-reusables',
    currentHabit: 'Single-Use Plastic Bags, Bottles, & Takeaway Cutlery',
    sustainableSwap: 'Cloth Tote Bags, Steel Flasks, & Reusable Tiffin Boxes',
    category: 'Consumption',
    budgetFit: 'Free / Saves Money',
    estimatedCo2Avoided: '~0.15–0.30 kg CO2 per week per household',
    emissionFactorNote:
      'Reduces plastic production lifecycle emissions and municipal landfill/incineration waste.',
    practicalTip:
      'Keep 2 folded cloth bags permanently in your backpack, scooter boot, or car glovebox.',
  },
];

export function getPersonalizedAlternatives(
  profile?: Partial<HouseholdProfile>
): SustainableAlternative[] {
  const mode = profile?.commuteMode;
  return [...SUSTAINABLE_ALTERNATIVES].sort((a, b) => {
    const aMatch = mode && a.relevantCommuteModes?.includes(mode) ? 1 : 0;
    const bMatch = mode && b.relevantCommuteModes?.includes(mode) ? 1 : 0;
    return bMatch - aMatch;
  });
}
