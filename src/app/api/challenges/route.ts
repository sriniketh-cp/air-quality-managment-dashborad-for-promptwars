import { NextRequest, NextResponse } from 'next/server';
import { attachSessionCookie } from '@/lib/server/http';
import {
  getChallengesForSession,
  getOrCreateSessionId,
  updateChallengeForSession,
} from '@/lib/server/store';

export async function GET() {
  const { sessionId, isNew } = await getOrCreateSessionId();
  const challenges = await getChallengesForSession(sessionId);
  return attachSessionCookie(NextResponse.json({ challenges }), sessionId, isNew);
}

export async function POST(req: NextRequest) {
  const { sessionId, isNew } = await getOrCreateSessionId();
  let body: { challengeId?: string; action?: 'join' | 'increment' };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  if (!body.challengeId || (body.action !== 'join' && body.action !== 'increment')) {
    return NextResponse.json(
      { error: 'challengeId and action ("join" or "increment") are required.' },
      { status: 400 }
    );
  }

  const challenges = await updateChallengeForSession(
    sessionId,
    body.challengeId,
    body.action
  );
  if (!challenges) {
    return NextResponse.json({ error: 'Challenge not found.' }, { status: 404 });
  }

  return attachSessionCookie(NextResponse.json({ challenges }), sessionId, isNew);
}
