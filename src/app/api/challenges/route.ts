import { NextRequest, NextResponse } from 'next/server';
import { attachSessionCookie, parseJsonObject } from '@/lib/server/http';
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
  const parsed = await parseJsonObject(req);
  if (!parsed.ok) return parsed.response;

  const challengeId =
    typeof parsed.data.challengeId === 'string' ? parsed.data.challengeId : '';
  const action = parsed.data.action;

  if (!challengeId || (action !== 'join' && action !== 'increment')) {
    return NextResponse.json(
      { error: 'challengeId and action ("join" or "increment") are required.' },
      { status: 400 }
    );
  }

  const challenges = await updateChallengeForSession(sessionId, challengeId, action);
  if (!challenges) {
    return NextResponse.json({ error: 'Challenge not found.' }, { status: 404 });
  }

  return attachSessionCookie(NextResponse.json({ challenges }), sessionId, isNew);
}
