import type { ImpactSummary } from '@/lib/impact';
import type {
  AiStructuredAnswer,
  AqiScale,
  AqiSnapshot,
  CommunityChallenge,
  DailyRoutinePlan,
  GeoLocationResult,
  HouseholdProfile,
  ImpactAction,
} from '@/types/breathewise';

export class ApiClientError extends Error {
  public readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function parseJsonOrThrow<T>(res: Response, fallbackMsg: string): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new ApiClientError(data.error || fallbackMsg, res.status);
  }
  return data;
}

export async function searchLocations(
  query: string,
  signal?: AbortSignal
): Promise<GeoLocationResult[]> {
  const res = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`, { signal });
  const data = await parseJsonOrThrow<{ results?: GeoLocationResult[] }>(
    res,
    'Location search failed.'
  );
  return data.results ?? [];
}

export async function fetchAqiSnapshot(
  lat: number,
  lon: number,
  label: string,
  scale: AqiScale,
  signal?: AbortSignal
): Promise<AqiSnapshot> {
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    label,
    scale,
  });
  const res = await fetch(`/api/aqi?${params.toString()}`, { signal });
  return parseJsonOrThrow<AqiSnapshot>(res, 'Could not fetch live air quality data.');
}

export async function fetchProfile(): Promise<HouseholdProfile | null> {
  const res = await fetch('/api/profile');
  const data = await parseJsonOrThrow<{ profile: HouseholdProfile | null }>(
    res,
    'Could not load profile.'
  );
  return data.profile;
}

export async function saveProfile(
  payload: Partial<HouseholdProfile>
): Promise<HouseholdProfile> {
  const res = await fetch('/api/profile', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ profile: HouseholdProfile }>(
    res,
    'Could not save profile.'
  );
  return data.profile;
}

export async function askAiAssistant(
  question: string,
  aqi: AqiSnapshot | null,
  profileOverride: HouseholdProfile | null
): Promise<AiStructuredAnswer> {
  const res = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, aqi, profileOverride }),
  });
  const data = await parseJsonOrThrow<{ answer: AiStructuredAnswer }>(
    res,
    'BreatheWise AI is currently unavailable.'
  );
  return data.answer;
}

export async function fetchRoutine(): Promise<DailyRoutinePlan | null> {
  const res = await fetch('/api/ai/routine');
  const data = await parseJsonOrThrow<{ routine: DailyRoutinePlan | null }>(
    res,
    'Could not load daily routine.'
  );
  return data.routine;
}

export async function generateRoutine(
  aqi: AqiSnapshot | null,
  profileOverride: HouseholdProfile | null
): Promise<DailyRoutinePlan> {
  const res = await fetch('/api/ai/routine', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ aqi, profileOverride }),
  });
  const data = await parseJsonOrThrow<{ routine: DailyRoutinePlan }>(
    res,
    'Could not generate daily routine.'
  );
  return data.routine;
}

export async function toggleRoutineItem(
  itemId: string,
  completed: boolean
): Promise<DailyRoutinePlan> {
  const res = await fetch('/api/ai/routine', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ itemId, completed }),
  });
  const data = await parseJsonOrThrow<{ routine: DailyRoutinePlan }>(
    res,
    'Could not update routine item.'
  );
  return data.routine;
}

export async function fetchImpact(): Promise<{
  actions: ImpactAction[];
  summary: ImpactSummary;
}> {
  const res = await fetch('/api/impact');
  return parseJsonOrThrow<{ actions: ImpactAction[]; summary: ImpactSummary }>(
    res,
    'Could not load impact data.'
  );
}

export async function logImpactPreset(presetId: string): Promise<{
  actions: ImpactAction[];
  summary: ImpactSummary;
}> {
  const res = await fetch('/api/impact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ presetId }),
  });
  return parseJsonOrThrow<{ actions: ImpactAction[]; summary: ImpactSummary }>(
    res,
    'Could not log action.'
  );
}

export async function fetchChallenges(): Promise<CommunityChallenge[]> {
  const res = await fetch('/api/challenges');
  const data = await parseJsonOrThrow<{ challenges: CommunityChallenge[] }>(
    res,
    'Could not load challenges.'
  );
  return data.challenges ?? [];
}

export async function updateChallenge(
  challengeId: string,
  action: 'join' | 'increment'
): Promise<CommunityChallenge[]> {
  const res = await fetch('/api/challenges', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ challengeId, action }),
  });
  const data = await parseJsonOrThrow<{ challenges: CommunityChallenge[] }>(
    res,
    'Could not update challenge.'
  );
  return data.challenges;
}
