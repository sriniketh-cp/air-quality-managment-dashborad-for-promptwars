export interface IndoorAirHack {
  id: string;
  title: string;
  category: 'Ventilation' | 'Filtration' | 'Cooking' | 'Dust & Smoke' | 'Maintenance';
  whatToDo: string;
  whyItMatters: string;
  costCategory: 'Free' | 'Low (₹100–₹1,000)' | 'Medium (₹1,000–₹6,000)' | 'Investment (₹6,000+)';
  difficulty: 'Easy' | 'Moderate' | 'Advanced';
  expectedBenefit: string;
  limitations: string;
  highSmogPriority: boolean;
}

export const INDOOR_AIR_HACKS: IndoorAirHack[] = [
  {
    id: 'timed-ventilation',
    title: 'Time Your Window Ventilation to Midday Dip',
    category: 'Ventilation',
    whatToDo:
      'Keep exterior windows and balcony doors sealed during early morning (6–9 AM) and late evening (7–11 PM) winter inversion peaks. Open windows for 15–20 minutes only between 1 PM and 4 PM when outdoor AQI is lower than indoor air.',
    whyItMatters:
      'Cold winter air traps vehicle and heating emissions near ground level overnight and early morning. Opening windows at 7 AM floods your home with peak PM2.5.',
    costCategory: 'Free',
    difficulty: 'Easy',
    expectedBenefit: 'Reduces indoor PM2.5 infiltration spikes by avoiding peak smog hours.',
    limitations:
      'If outdoor AQI stays Severe (>400) all day, keep windows closed and rely on filtration rather than natural ventilation.',
    highSmogPriority: true,
  },
  {
    id: 'damp-mopping',
    title: 'Switch from Dry Brooming to Damp Mopping & Wet Dusting',
    category: 'Dust & Smoke',
    whatToDo:
      'Replace dry jhadu/broom sweeping and dry feather dusters with a damp microfiber cloth and wet mop on floors, window sills, and fans.',
    whyItMatters:
      'Dry sweeping resuspends settled coarse dust (PM10) and fine particles (PM2.5) back into breathing height for hours.',
    costCategory: 'Free',
    difficulty: 'Easy',
    expectedBenefit: 'Prevents indoor dust resuspension during cleaning.',
    limitations:
      'Does not remove microscopic outdoor smoke already suspended in the air; pair with sealed window gaps.',
    highSmogPriority: true,
  },
  {
    id: 'kitchen-exhaust',
    title: 'Run Kitchen Chimney / Exhaust Fan & Cover Pans While Cooking',
    category: 'Cooking',
    whatToDo:
      'Turn on the kitchen exhaust fan or chimney before lighting the stove, keep lids on pots when boiling/simmering, and keep it running 10 minutes after finishing.',
    whyItMatters:
      'Indian tadka/frying and gas combustion release high concentrations of PM2.5, NO2, and ultrafine particles directly inside the home.',
    costCategory: 'Free',
    difficulty: 'Easy',
    expectedBenefit: 'Captures cooking-generated PM2.5 and NO2 at the source before it spreads to bedrooms.',
    limitations:
      'If using a ductless recirculating chimney, clean or replace charcoal/baffle filters regularly or it only redistributes smoke.',
    highSmogPriority: true,
  },
  {
    id: 'eliminate-indoor-smoke',
    title: 'Pause Incense (Agarbatti/Dhoop), Mosquito Coils & Indoor Smoke',
    category: 'Dust & Smoke',
    whatToDo:
      'Avoid burning agarbatti, dhoop, scented candles, or mosquito coils indoors during winter smog days. Use electric liquid vaporizers or window mesh screens instead of coils.',
    whyItMatters:
      'A single incense stick or mosquito coil in a closed room can push indoor PM2.5 above 300 µg/m³—worse than heavy outdoor traffic.',
    costCategory: 'Low (₹100–₹1,000)',
    difficulty: 'Easy',
    expectedBenefit: 'Eliminates one of the largest controllable indoor PM2.5 and VOC sources.',
    limitations:
      'Requires household habit changes; electric vaporizers still need mild ventilation when outdoor air permits.',
    highSmogPriority: true,
  },
  {
    id: 'door-window-sealing',
    title: 'Seal Door & Window Gaps with Weatherstripping or Rolled Towels',
    category: 'Ventilation',
    whatToDo:
      'Apply adhesive foam weatherstripping tape around leaky wooden/sliding window frames and place a draft stopper or rolled damp towel under exterior doors.',
    whyItMatters:
      'Gaps around Indian apartment balcony sliders allow polluted air to continuously leak in even when windows appear closed.',
    costCategory: 'Low (₹100–₹1,000)',
    difficulty: 'Easy',
    expectedBenefit: 'Slows outdoor smog infiltration and improves air purifier efficiency.',
    limitations:
      'Never seal rooms completely airtight if using unvented gas appliances or biomass heaters—maintain safe oxygen/CO2 balance.',
    highSmogPriority: true,
  },
  {
    id: 'hepa-purifier-sizing',
    title: 'Use a True HEPA (H13/H14) Purifier Sized to Room Area (CADR)',
    category: 'Filtration',
    whatToDo:
      'Choose a purifier with a True HEPA filter (avoid ionizers/ozone generators) whose CADR matches your bedroom size, and keep bedroom doors closed while sleeping.',
    whyItMatters:
      'True HEPA mechanically captures 99.97% of 0.3-micron particles, creating a cleaner 8-hour sleep recovery zone for children and elderly.',
    costCategory: 'Investment (₹6,000+)',
    difficulty: 'Moderate',
    expectedBenefit: 'Can lower bedroom PM2.5 significantly when doors/windows are closed.',
    limitations:
      'Only cleans the room it is in; requires periodic pre-filter vacuuming and HEPA replacement every 6–12 months.',
    highSmogPriority: true,
  },
  {
    id: 'diy-box-fan-filter',
    title: 'Budget Alternative: MERV-13 / HEPA Replacement Filter + Box Fan',
    category: 'Filtration',
    whatToDo:
      'If a commercial purifier is out of budget, tape a pleated MERV-13 or replacement HEPA filter tightly to the intake side of a standard table/box fan.',
    whyItMatters:
      'Pulling room air through a high-efficiency pleated filter captures fine particulate matter at a fraction of commercial purifier cost.',
    costCategory: 'Medium (₹1,000–₹6,000)',
    difficulty: 'Moderate',
    expectedBenefit: 'Provides meaningful particulate filtration for one bedroom on a modest budget.',
    limitations:
      'Noisier than dedicated purifiers and does not remove gaseous pollutants (NO2/VOCs) without an activated carbon layer.',
    highSmogPriority: false,
  },
  {
    id: 'filter-maintenance',
    title: 'Clean AC & Purifier Pre-Filters Every 2 Weeks During Smog Season',
    category: 'Maintenance',
    whatToDo:
      'Wash split-AC mesh filters with water and vacuum purifier pre-filters every 14 days during high-PM10 winter months.',
    whyItMatters:
      'Clogged pre-filters restrict airflow, cut filtration efficiency, and increase electricity consumption.',
    costCategory: 'Free',
    difficulty: 'Easy',
    expectedBenefit: 'Maintains airflow, lowers electricity use, and extends expensive HEPA filter life.',
    limitations:
      'Standard split-AC mesh filters only trap large dust/hair, NOT PM2.5—do not rely on an AC alone to clean smog.',
    highSmogPriority: false,
  },
  {
    id: 'houseplants-reality',
    title: 'Houseplants: Great for Comfort, Not a Substitute for PM2.5 Filtration',
    category: 'Dust & Smoke',
    whatToDo:
      'Keep indoor plants if you enjoy greenery, wipe their leaves with a damp cloth weekly, and pair them with real ventilation/filtration.',
    whyItMatters:
      'Many people rely on snake plants or peace lilies during severe smog, delaying real protective measures.',
    costCategory: 'Low (₹100–₹1,000)',
    difficulty: 'Easy',
    expectedBenefit: 'Improves visual comfort and minor humidity; wipeable leaves collect settled coarse dust.',
    limitations:
      'IMPORTANT: Houseplants alone CANNOT meaningfully remove harmful PM2.5 particulate pollution or winter smog. Overwatering can also raise indoor mold.',
    highSmogPriority: false,
  },
];
