import { NextRequest, NextResponse } from 'next/server';
import { attachSessionCookie } from '@/lib/server/http';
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

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const validation = validateProfilePayload(body);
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
