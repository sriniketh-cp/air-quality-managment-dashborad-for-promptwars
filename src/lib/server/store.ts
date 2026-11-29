import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { cookies } from 'next/headers';
import type {
  CommunityChallenge,
  DailyRoutinePlan,
  HouseholdProfile,
  ImpactAction,
} from '@/types/breathewise';

export const SESSION_COOKIE_NAME = 'bw_session';

interface UserSessionData {
  profile: HouseholdProfile | null;
  impactActions: ImpactAction[];
  routine: DailyRoutinePlan | null;
  joinedChallenges: Record<string, { joined: boolean; progress: number }>;
}

interface CommunityChallengeSeed {
  id: string;
  title: string;
  description: string;
  category: string;
  durationDays: number;
  targetActions: number;
  baseParticipants: number;
  baseCompletions: number;
}

const CHALLENGE_SEEDS: CommunityChallengeSeed[] = [
  {
    id: 'low-emission-commute-7d',
    title: '7 Days of Low-Emission Commuting',
    description:
      'Replace solo car or two-wheeler trips with metro, bus, carpooling, or walking (when AQI allows) for 7 days.',
    category: 'Mobility',
    durationDays: 7,
    targetActions: 7,
    baseParticipants: 142,
    baseCompletions: 68,
  },
  {
    id: 'smoke-free-household',
    title: 'Smoke-Free Household Challenge',
    description:
      'Avoid indoor agarbatti, dhoop, mosquito coils, and use kitchen exhaust during cooking for a cleaner indoor sanctuary.',
    category: 'Indoor Air',
    durationDays: 7,
    targetActions: 7,
    baseParticipants: 198,
    baseCompletions: 114,
  },
  {
    id: 'zero-waste-burning',
    title: 'Zero Leaf & Trash Burning Pledge',
    description:
      'Segregate dry leaves and household waste for municipal collection or composting—never burn waste outdoors.',
    category: 'Neighborhood',
    durationDays: 14,
    targetActions: 5,
    baseParticipants: 89,
    baseCompletions: 51,
  },
  {
    id: 'reduce-errand-trips',
    title: 'Combined Errands Week',
    description:
      'Batch grocery, pharmacy, and local errands into a single planned trip to cut cold-start vehicle emissions.',
    category: 'Mobility',
    durationDays: 7,
    targetActions: 4,
    baseParticipants: 116,
    baseCompletions: 73,
  },
  {
    id: 'energy-saving-week',
    title: 'Energy-Saving & Standby-Off Week',
    description:
      'Set AC to 24°C–26°C, switch off standby appliances at night, and shift to LED bulbs where possible.',
    category: 'Energy',
    durationDays: 7,
    targetActions: 7,
    baseParticipants: 164,
    baseCompletions: 95,
  },
];

interface StoreData {
  sessions: Record<string, UserSessionData>;
  communityExtras: Record<string, { extraParticipants: number; extraCompletions: number }>;
}

let memoryStore: StoreData | null = null;

function emptyStore(): StoreData {
  return {
    sessions: {},
    communityExtras: {},
  };
}

async function resolveStorePath(): Promise<string | null> {
  const localDir = path.join(process.cwd(), '.data');
  try {
    await fs.mkdir(localDir, { recursive: true });
    return path.join(localDir, 'breathewise-store.json');
  } catch {
    try {
      const tmpDir = path.join(os.tmpdir(), 'breathewise-data');
      await fs.mkdir(tmpDir, { recursive: true });
      return path.join(tmpDir, 'breathewise-store.json');
    } catch {
      return null;
    }
  }
}

async function loadStore(): Promise<StoreData> {
  if (memoryStore) return memoryStore;
  const filePath = await resolveStorePath();
  if (!filePath) {
    memoryStore = emptyStore();
    return memoryStore;
  }
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as StoreData;
    memoryStore = {
      sessions: parsed.sessions ?? {},
      communityExtras: parsed.communityExtras ?? {},
    };
    return memoryStore;
  } catch {
    memoryStore = emptyStore();
    return memoryStore;
  }
}

async function saveStore(data: StoreData): Promise<void> {
  memoryStore = data;
  const filePath = await resolveStorePath();
  if (!filePath) return;
  try {
    await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch {
    // Graceful fallback to in-memory store on read-only environments
  }
}

export async function getOrCreateSessionId(): Promise<{
  sessionId: string;
  isNew: boolean;
}> {
  const cookieStore = await cookies();
  const existing = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (existing && /^[a-zA-Z0-9-]{16,64}$/.test(existing)) {
    return { sessionId: existing, isNew: false };
  }
  return { sessionId: randomUUID(), isNew: true };
}

function getOrInitSession(store: StoreData, sessionId: string): UserSessionData {
  if (!store.sessions[sessionId]) {
    store.sessions[sessionId] = {
      profile: null,
      impactActions: [],
      routine: null,
      joinedChallenges: {},
    };
  }
  return store.sessions[sessionId];
}

export async function getSessionProfile(sessionId: string): Promise<HouseholdProfile | null> {
  const store = await loadStore();
  return store.sessions[sessionId]?.profile ?? null;
}

export async function saveSessionProfile(
  sessionId: string,
  profile: HouseholdProfile
): Promise<HouseholdProfile> {
  const store = await loadStore();
  const session = getOrInitSession(store, sessionId);
  session.profile = profile;
  await saveStore(store);
  return profile;
}

export async function deleteSessionProfile(sessionId: string): Promise<void> {
  const store = await loadStore();
  if (store.sessions[sessionId]) {
    delete store.sessions[sessionId];
    await saveStore(store);
  }
}

export async function getSessionImpactActions(sessionId: string): Promise<ImpactAction[]> {
  const store = await loadStore();
  return store.sessions[sessionId]?.impactActions ?? [];
}

export async function addSessionImpactAction(
  sessionId: string,
  action: ImpactAction
): Promise<ImpactAction[]> {
  const store = await loadStore();
  const session = getOrInitSession(store, sessionId);
  session.impactActions = [action, ...session.impactActions].slice(0, 200);
  await saveStore(store);
  return session.impactActions;
}

export async function getSessionRoutine(sessionId: string): Promise<DailyRoutinePlan | null> {
  const store = await loadStore();
  return store.sessions[sessionId]?.routine ?? null;
}

export async function saveSessionRoutine(
  sessionId: string,
  routine: DailyRoutinePlan
): Promise<DailyRoutinePlan> {
  const store = await loadStore();
  const session = getOrInitSession(store, sessionId);
  session.routine = routine;
  await saveStore(store);
  return routine;
}

export async function getChallengesForSession(sessionId: string): Promise<CommunityChallenge[]> {
  const store = await loadStore();
  const session = store.sessions[sessionId];
  return CHALLENGE_SEEDS.map((seed) => {
    const extra = store.communityExtras[seed.id] ?? {
      extraParticipants: 0,
      extraCompletions: 0,
    };
    const userState = session?.joinedChallenges[seed.id] ?? {
      joined: false,
      progress: 0,
    };
    return {
      id: seed.id,
      title: seed.title,
      description: seed.description,
      category: seed.category,
      durationDays: seed.durationDays,
      targetActions: seed.targetActions,
      participantsCount: seed.baseParticipants + extra.extraParticipants,
      communityCompletions: seed.baseCompletions + extra.extraCompletions,
      userJoined: userState.joined,
      userProgress: userState.progress,
    };
  });
}

export async function updateChallengeForSession(
  sessionId: string,
  challengeId: string,
  action: 'join' | 'increment'
): Promise<CommunityChallenge[] | null> {
  const seed = CHALLENGE_SEEDS.find((c) => c.id === challengeId);
  if (!seed) return null;

  const store = await loadStore();
  const session = getOrInitSession(store, sessionId);
  const current = session.joinedChallenges[challengeId] ?? { joined: false, progress: 0 };
  const extra = store.communityExtras[challengeId] ?? {
    extraParticipants: 0,
    extraCompletions: 0,
  };

  if (action === 'join' && !current.joined) {
    current.joined = true;
    extra.extraParticipants += 1;
  } else if (action === 'increment') {
    if (!current.joined) {
      current.joined = true;
      extra.extraParticipants += 1;
    }
    const wasComplete = current.progress >= seed.targetActions;
    current.progress = Math.min(seed.targetActions, current.progress + 1);
    if (!wasComplete && current.progress >= seed.targetActions) {
      extra.extraCompletions += 1;
    }
  }

  session.joinedChallenges[challengeId] = current;
  store.communityExtras[challengeId] = extra;
  await saveStore(store);
  return getChallengesForSession(sessionId);
}
