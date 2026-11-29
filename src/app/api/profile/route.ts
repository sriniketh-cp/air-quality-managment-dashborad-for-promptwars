import { NextRequest, NextResponse } from 'next/server';
import { attachSessionCookie, parseJsonObject } from '@/lib/server/http';
import {
  deleteSessionProfile,
  getOrCreateSessionId,
  getSessionProfile,
  saveSessionProfile,
} from '@/lib/server/store';
import { validateProfilePayload } from '@/lib/server/validation';

export async function GET() {
  const { sessionId, isNew } = await getOrCreateSessionId();
  const profile = await getSessionProfile(sessionId);
  return attachSessionCookie(NextResponse.json({ profile }), sessionId, isNew);
}

export async function PUT(req: NextRequest) {
  const { sessionId, isNew } = await getOrCreateSessionId();
  const parsed = await parseJsonObject(req);
  if (!parsed.ok) return parsed.response;

  const validation = validateProfilePayload(parsed.data);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  await saveSessionProfile(sessionId, validation.profile);
  return attachSessionCookie(
    NextResponse.json({ profile: validation.profile }),
    sessionId,
    isNew
  );
}

export async function DELETE() {
  const { sessionId } = await getOrCreateSessionId();
  await deleteSessionProfile(sessionId);
  return NextResponse.json({ cleared: true });
}
