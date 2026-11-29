import { NextRequest, NextResponse } from 'next/server';
import { askBreatheWiseAi, GeminiUnavailableError } from '@/lib/server/gemini';
import { checkRateLimit } from '@/lib/server/rate-limit';
import {
  getOrCreateSessionId,
  getSessionProfile,
  SESSION_COOKIE_NAME,
} from '@/lib/server/store';
import type { AqiSnapshot, HouseholdProfile } from '@/types/breathewise';

export async function POST(req: NextRequest) {
  const { sessionId, isNew } = await getOrCreateSessionId();

  const rate = checkRateLimit(`ai-chat:${sessionId}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Rate limit reached. Please wait ${rate.retryAfterSeconds}s before asking another AI question.`,
      },
      { status: 429 }
    );
  }

  let body: {
    question?: unknown;
    aqi?: Partial<AqiSnapshot> | null;
    profileOverride?: Partial<HouseholdProfile> | null;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request.' }, { status: 400 });
  }

  const question =
    typeof body.question === 'string'
      ? body.question.replace(/[<>]/g, '').trim().slice(0, 500)
      : '';

  if (question.length < 3) {
    return NextResponse.json(
      { error: 'Please enter a question of at least 3 characters.' },
      { status: 400 }
    );
  }

  const savedProfile = await getSessionProfile(sessionId);
  const profile = savedProfile ?? body.profileOverride ?? null;

  try {
    const answer = await askBreatheWiseAi(question, profile, body.aqi ?? null);
    const res = NextResponse.json({ answer });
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
  } catch (err) {
    if (err instanceof GeminiUnavailableError) {
      return NextResponse.json(
        {
          error: err.message,
          code: err.code,
          setupHint: 'Set GEMINI_API_KEY in .env.local or deployment environment variables.',
        },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: 'Unexpected error while generating AI response.' },
      { status: 500 }
    );
  }
}
