import { NextRequest, NextResponse } from 'next/server';
import {
  deleteSessionProfile,
  getOrCreateSessionId,
  getSessionProfile,
  saveSessionProfile,
  SESSION_COOKIE_NAME,
} from '@/lib/server/store';
import type {
  AqiScale,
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

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[<>]/g, '').trim().slice(0, maxLen);
}

function attachSessionCookie(res: NextResponse, sessionId: string, isNew: boolean) {
  if (isNew) {
    res.cookies.set(SESSION_COOKIE_NAME, sessionId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return res;
}

export async function GET() {
  const { sessionId, isNew } = await getOrCreateSessionId();
  const profile = await getSessionProfile(sessionId);
  const res = NextResponse.json({ profile });
  return attachSessionCookie(res, sessionId, isNew);
}

export async function PUT(req: NextRequest) {
  const { sessionId, isNew } = await getOrCreateSessionId();

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const city = sanitizeText(body.city, 80);
  if (city.length < 2) {
    return NextResponse.json(
      { error: 'Please provide a valid city name (at least 2 characters).' },
      { status: 400 }
    );
  }

  const lat = Number(body.latitude);
  const lon = Number(body.longitude);
  if (Number.isNaN(lat) || Number.isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return NextResponse.json(
      { error: 'Valid location coordinates are required.' },
      { status: 400 }
    );
  }

  const householdSize = Math.max(1, Math.min(20, Math.round(Number(body.householdSize) || 2)));
  const outdoorMinutesPerDay = Math.max(
    0,
    Math.min(720, Math.round(Number(body.outdoorMinutesPerDay) || 45))
  );
  const monthlyBudgetInr = Math.max(
    0,
    Math.min(500000, Math.round(Number(body.monthlyBudgetInr) || 0))
  );

  const scale: AqiScale = body.aqiScalePreference === 'US_EPA' ? 'US_EPA' : 'IN_NAQI';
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

  const profile: HouseholdProfile = {
    city,
    locality: sanitizeText(body.locality, 80),
    country: sanitizeText(body.country, 60) || 'India',
    latitude: lat,
    longitude: lon,
    aqiScalePreference: scale,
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
  };

  await saveSessionProfile(sessionId, profile);
  const res = NextResponse.json({ profile });
  return attachSessionCookie(res, sessionId, isNew);
}

export async function DELETE() {
  const { sessionId } = await getOrCreateSessionId();
  await deleteSessionProfile(sessionId);
  return NextResponse.json({ cleared: true });
}
