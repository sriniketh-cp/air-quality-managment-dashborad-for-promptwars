import crypto from 'node:crypto';
import { getCached, setCached } from '@/lib/server/cache';
import type {
  AiStructuredAnswer,
  AqiSnapshot,
  DailyRoutinePlan,
  HouseholdProfile,
  RoutineItem,
} from '@/types/breathewise';

const GEMINI_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.7-flash',
  'gemini-3.5-flash',
  'gemini-flash-latest',
];

function getGeminiEndpoint(model: string): string {
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
}

export class GeminiUnavailableError extends Error {
  public readonly code: 'MISSING_KEY' | 'UPSTREAM_ERROR' | 'INVALID_RESPONSE';
  constructor(
    message: string,
    code: 'MISSING_KEY' | 'UPSTREAM_ERROR' | 'INVALID_RESPONSE'
  ) {
    super(message);
    this.code = code;
  }
}

function getApiKey(): string {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) {
    throw new GeminiUnavailableError(
      'GEMINI_API_KEY is not configured on the server. Add a free Google AI Studio key to your environment variables to enable BreatheWise AI.',
      'MISSING_KEY'
    );
  }
  return key;
}

async function callGeminiJson<T>(
  systemInstruction: string,
  userPrompt: string,
  cacheKeyPrefix: string
): Promise<{ data: T; cached: boolean; modelUsed: string }> {
  const key = getApiKey();
  const promptHash = crypto
    .createHash('sha256')
    .update(`${systemInstruction}::${userPrompt}`)
    .digest('hex');
  const cacheKey = `${cacheKeyPrefix}:${promptHash}`;

  const cached = getCached<{ data: T; modelUsed: string }>(cacheKey);
  if (cached) {
    return { data: cached.data, cached: true, modelUsed: cached.modelUsed };
  }

  let lastError: GeminiUnavailableError | null = null;

  for (const model of GEMINI_MODELS) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20_000);

    try {
      const res = await fetch(`${getGeminiEndpoint(model)}?key=${encodeURIComponent(key)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemInstruction }],
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: userPrompt }],
            },
          ],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 2400,
            responseMimeType: 'application/json',
          },
        }),
      });

      if (!res.ok) {
        const shouldRetryNextModel = res.status === 404 || res.status === 503 || res.status === 429;
        lastError = new GeminiUnavailableError(
          `Gemini AI service returned status ${res.status}. Please try again shortly.`,
          'UPSTREAM_ERROR'
        );
        if (shouldRetryNextModel) {
          continue;
        }
        throw lastError;
      }

      const payload = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };

      const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        lastError = new GeminiUnavailableError(
          `Gemini (${model}) returned an empty response.`,
          'INVALID_RESPONSE'
        );
        continue;
      }

      const cleaned = rawText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```$/i, '')
        .trim();

      const parsed = JSON.parse(cleaned) as T;
      setCached(cacheKey, { data: parsed, modelUsed: model }, 15 * 60 * 1000);
      return { data: parsed, cached: false, modelUsed: model };
    } catch (err) {
      if (err instanceof GeminiUnavailableError) {
        lastError = err;
        continue;
      }
      lastError = new GeminiUnavailableError(
        'Could not reach Gemini AI service right now. Please try again shortly.',
        'UPSTREAM_ERROR'
      );
    } finally {
      clearTimeout(timeout);
    }
  }

  throw (
    lastError ??
    new GeminiUnavailableError(
      'All configured Gemini models are temporarily unavailable.',
      'UPSTREAM_ERROR'
    )
  );
}

function summarizeContext(
  profile: Partial<HouseholdProfile> | null,
  aqi: Partial<AqiSnapshot> | null
): string {
  const loc = profile
    ? `${profile.locality ? profile.locality + ', ' : ''}${profile.city ?? 'Unknown'}, ${profile.country ?? ''}`
    : aqi?.locationLabel ?? 'Location not set';

  const profileText = profile
    ? [
        `Location: ${loc}`,
        `Household size: ${profile.householdSize ?? 'Not specified'}`,
        `Children at home: ${profile.hasChildren ? 'Yes' : 'No'}`,
        `Elderly at home: ${profile.hasElderly ? 'Yes' : 'No'}`,
        `Commute mode: ${profile.commuteMode ?? 'Not specified'}`,
        `Daily outdoor time: ${profile.outdoorMinutesPerDay ?? 'Not specified'} mins`,
        `Cooking fuel: ${profile.cookingFuel ?? 'Not specified'}`,
        `Ventilation: ${profile.ventilationCondition ?? 'Not specified'}`,
        `Owns air purifier: ${profile.hasAirPurifier ? 'Yes' : 'No'}`,
        `Budget tier: ${profile.budgetTier ?? 'zero_low'} (~₹${profile.monthlyBudgetInr ?? 0}/month)`,
        `Lifestyle preferences: ${(profile.lifestylePreferences ?? []).join(', ') || 'None specified'}`,
      ].join('\n')
    : 'Household profile: Not completed yet (give general practical advice suitable for urban households).';

  const aqiText = aqi?.indexValue !== undefined && aqi?.indexValue !== null
    ? [
        `Current Air Quality (${aqi.isDemo ? 'DEMO SAMPLE DATA' : aqi.source ?? 'Live Data'}):`,
        `Index: ${aqi.indexValue} (${aqi.category?.label ?? 'Unknown'} on ${aqi.category?.scaleName ?? aqi.scaleUsed})`,
        `PM2.5: ${aqi.pollutants?.pm25 ?? 'N/A'} µg/m³, PM10: ${aqi.pollutants?.pm10 ?? 'N/A'} µg/m³`,
        `NO2: ${aqi.pollutants?.no2 ?? 'N/A'} µg/m³, O3: ${aqi.pollutants?.o3 ?? 'N/A'} µg/m³`,
        `Timestamp: ${aqi.timestamp ?? 'Unknown'}`,
      ].join('\n')
    : 'Current Air Quality: Live AQI data is currently unavailable.';

  return `${profileText}\n\n${aqiText}`;
}

export async function askBreatheWiseAi(
  question: string,
  profile: Partial<HouseholdProfile> | null,
  aqi: Partial<AqiSnapshot> | null
): Promise<AiStructuredAnswer> {
  const systemInstruction = `You are BreatheWise AI, a practical, empathetic, India-first (and globally aware) air quality and sustainable living assistant.
STRICT RULES:
1. Use simple, jargon-free language for everyday families.
2. Personalize strictly to the user's location, household profile (children/elderly, purifier ownership, cooking fuel, commute, budget), and current AQI data.
3. Never provide medical diagnoses or guarantee protection against pollution. If symptoms are severe or concerning, advise consulting a qualified healthcare professional.
4. Never claim that houseplants alone can meaningfully remove harmful particulate pollution (PM2.5).
5. Never claim that an individual's actions directly cause a measurable change in city-wide AQI.
6. Do not invent live AQI numbers if AQI is marked unavailable.
7. Return ONLY valid JSON matching this exact schema:
{
  "situationAssessment": "2-3 sentences assessing the user's current air quality and household context.",
  "recommendedActions": ["3 to 5 concise, budget-aware actions"],
  "implementationSteps": ["3 to 5 concrete step-by-step actions the family can do today"],
  "estimatedImpact": "Honest, realistic explanation of exposure reduction or estimated CO2/emission impact.",
  "reasoning": "Simple explanation of why these recommendations fit their profile and air quality.",
  "medicalDisclaimer": "1-sentence reminder that this is informational guidance, not medical advice, and to consult a healthcare professional for severe symptoms."
}`;

  const normalizedQuestion = question.replace(/\s+/g, ' ').trim();
  const userPrompt = `CONTEXT:\n${summarizeContext(profile, aqi)}\n\nUSER QUESTION:\n${normalizedQuestion}`;

  const { data, cached, modelUsed } = await callGeminiJson<
    Omit<AiStructuredAnswer, 'modelUsed' | 'cached'>
  >(systemInstruction, userPrompt, 'ai-chat');

  if (
    !data ||
    typeof data.situationAssessment !== 'string' ||
    !data.situationAssessment.trim() ||
    !Array.isArray(data.recommendedActions)
  ) {
    throw new GeminiUnavailableError(
      'Gemini returned an unexpected response structure. Please try asking again.',
      'INVALID_RESPONSE'
    );
  }

  return {
    situationAssessment: data.situationAssessment || 'Assessment unavailable.',
    recommendedActions: Array.isArray(data.recommendedActions) ? data.recommendedActions : [],
    implementationSteps: Array.isArray(data.implementationSteps) ? data.implementationSteps : [],
    estimatedImpact: data.estimatedImpact || 'Helps reduce personal exposure or household emissions.',
    reasoning: data.reasoning || 'Tailored to your household profile and current conditions.',
    medicalDisclaimer:
      data.medicalDisclaimer ||
      'This guidance is informational only and not a medical diagnosis. Consult a qualified healthcare professional if anyone experiences severe or persistent breathing symptoms.',
    modelUsed,
    cached,
  };
}

export async function generateDailyRoutineWithGemini(
  profile: Partial<HouseholdProfile> | null,
  aqi: Partial<AqiSnapshot> | null
): Promise<DailyRoutinePlan> {
  const systemInstruction = `You are BreatheWise AI generating a personalized 8-part daily routine for a household navigating urban air pollution.
STRICT RULES:
1. Cover all 8 categories exactly once: "Morning", "Exercise", "Commute", "Errands", "Cleaning", "Cooking", "Evening", "Nighttime".
2. Adapt to AQI severity, presence of children/elderly, air purifier ownership, cooking fuel, commute mode, and budget.
3. Never claim houseplants alone clean PM2.5. Never give medical diagnoses.
4. Return ONLY valid JSON matching this exact schema:
{
  "aqiSummary": "1-sentence summary of the air quality context used for today's plan.",
  "items": [
    {
      "id": "unique-slug",
      "timeSlot": "e.g., 6:30 AM – 8:00 AM",
      "category": "Morning | Exercise | Commute | Errands | Cleaning | Cooking | Evening | Nighttime",
      "title": "Short action title",
      "action": "Specific practical recommendation",
      "whyItMatters": "1-sentence explanation of exposure or emission benefit",
      "alternative": "Budget or schedule alternative"
    }
  ]
}`;

  const userPrompt = `Generate today's personalized low-exposure, low-emission daily routine.\n\n${summarizeContext(profile, aqi)}`;

  const { data } = await callGeminiJson<{
    aqiSummary: string;
    items: Array<Omit<RoutineItem, 'completed'>>;
  }>(systemInstruction, userPrompt, 'ai-routine');

  if (!data || !Array.isArray(data.items) || data.items.length === 0) {
    throw new GeminiUnavailableError(
      'Gemini returned an incomplete daily routine. Please try generating again.',
      'INVALID_RESPONSE'
    );
  }

  const items: RoutineItem[] = data.items.map((item, idx) => ({
    id: item.id || `routine-${idx + 1}`,
    timeSlot: item.timeSlot || 'Today',
    category: item.category || 'Morning',
    title: item.title || 'Daily Clean-Air Action',
    action: item.action || '',
    whyItMatters: item.whyItMatters || '',
    alternative: item.alternative || 'Adjust timing to midday when air mixes better.',
    completed: false,
  }));

  return {
    generatedAt: new Date().toISOString(),
    locationLabel:
      profile?.city
        ? `${profile.locality ? profile.locality + ', ' : ''}${profile.city}`
        : aqi?.locationLabel ?? 'Your Household',
    aqiSummary: data.aqiSummary || 'Personalized to your current household profile.',
    source: 'gemini',
    items,
  };
}
