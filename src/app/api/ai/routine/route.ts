import { NextRequest, NextResponse } from 'next/server';
import {
  GeminiUnavailableError,
  generateDailyRoutineWithGemini,
} from '@/lib/server/gemini';
import { checkRateLimit } from '@/lib/server/rate-limit';
import {
  getOrCreateSessionId,
  getSessionProfile,
  getSessionRoutine,
  saveSessionRoutine,
  SESSION_COOKIE_NAME,
} from '@/lib/server/store';
import type { AqiSnapshot, HouseholdProfile } from '@/types/breathewise';

export async function GET() {
  const { sessionId, isNew } = await getOrCreateSessionId();
  const routine = await getSessionRoutine(sessionId);
  const res = NextResponse.json({ routine });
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

  const rate = checkRateLimit(`ai-routine:${sessionId}`, 6, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Please wait ${rate.retryAfterSeconds}s before generating another daily plan.`,
      },
      { status: 429 }
    );
  }

  let body: {
    aqi?: Partial<AqiSnapshot> | null;
    profileOverride?: Partial<HouseholdProfile> | null;
  } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    // empty body allowed
  }

  const savedProfile = await getSessionProfile(sessionId);
  const profile = savedProfile ?? body.profileOverride ?? null;

  try {
    const routine = await generateDailyRoutineWithGemini(profile, body.aqi ?? null);
    await saveSessionRoutine(sessionId, routine);
    const res = NextResponse.json({ routine });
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
      { error: 'Could not generate daily routine right now.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const { sessionId } = await getOrCreateSessionId();
  const routine = await getSessionRoutine(sessionId);
  if (!routine) {
    return NextResponse.json({ error: 'No routine found to update.' }, { status: 404 });
  }

  let body: { itemId?: string; completed?: boolean };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  if (!body.itemId) {
    return NextResponse.json({ error: 'itemId is required.' }, { status: 400 });
  }

  routine.items = routine.items.map((item) =>
    item.id === body.itemId ? { ...item, completed: Boolean(body.completed) } : item
  );
  await saveSessionRoutine(sessionId, routine);
  return NextResponse.json({ routine });
}
