import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { IMPACT_PRESETS, summarizeImpact } from '@/lib/impact';
import {
  addSessionImpactAction,
  getOrCreateSessionId,
  getSessionImpactActions,
  getSessionProfile,
  SESSION_COOKIE_NAME,
} from '@/lib/server/store';
import type { ImpactAction } from '@/types/breathewise';

export async function GET() {
  const { sessionId, isNew } = await getOrCreateSessionId();
  const [actions, profile] = await Promise.all([
    getSessionImpactActions(sessionId),
    getSessionProfile(sessionId),
  ]);
  const summary = summarizeImpact(actions, profile?.householdSize ?? 2);
  const res = NextResponse.json({ actions, summary });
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

export async function POST(req: NextRequest) {
  const { sessionId, isNew } = await getOrCreateSessionId();
  let body: { presetId?: string };
  try {
    body = (await req.json()) as { presetId?: string };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  const preset = IMPACT_PRESETS.find((p) => p.id === body.presetId);
  if (!preset) {
    return NextResponse.json({ error: 'Unknown impact action preset.' }, { status: 400 });
  }

  const action: ImpactAction = {
    id: randomUUID(),
    category: preset.category,
    label: preset.label,
    co2AvoidedKg: preset.co2AvoidedKg,
    tripsAvoided: preset.tripsAvoided,
    energySavedKwh: preset.energySavedKwh,
    timestamp: new Date().toISOString(),
  };

  const [actions, profile] = await Promise.all([
    addSessionImpactAction(sessionId, action),
    getSessionProfile(sessionId),
  ]);
  const summary = summarizeImpact(actions, profile?.householdSize ?? 2);
  const res = NextResponse.json({ actions, summary });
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
