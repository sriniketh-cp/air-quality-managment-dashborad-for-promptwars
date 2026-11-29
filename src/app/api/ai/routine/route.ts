import { NextRequest, NextResponse } from 'next/server';
import {
  GeminiUnavailableError,
  generateDailyRoutineWithGemini,
} from '@/lib/server/gemini';
import { attachSessionCookie, getClientRateLimitKey } from '@/lib/server/http';
import { checkRateLimit } from '@/lib/server/rate-limit';
import {
  getOrCreateSessionId,
  getSessionProfile,
  getSessionRoutine,
  saveSessionRoutine,
} from '@/lib/server/store';
import {
  sanitizeAqiContext,
  sanitizePartialProfile,
  sanitizeText,
} from '@/lib/server/validation';

export async function GET() {
  const { sessionId, isNew } = await getOrCreateSessionId();
  const routine = await getSessionRoutine(sessionId);
  return attachSessionCookie(NextResponse.json({ routine }), sessionId, isNew);
}

export async function POST(req: NextRequest) {
  const { sessionId, isNew } = await getOrCreateSessionId();

  const rate = checkRateLimit(
    getClientRateLimitKey(req, 'ai-routine', sessionId),
    6,
    60_000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Please wait ${rate.retryAfterSeconds}s before generating another daily plan.`,
      },
      { status: 429 }
    );
  }

  let body: {
    aqi?: unknown;
    profileOverride?: unknown;
  } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    // empty body allowed
  }

  const savedProfile = await getSessionProfile(sessionId);
  const profile = savedProfile ?? sanitizePartialProfile(body.profileOverride);
  const safeAqi = sanitizeAqiContext(body.aqi);

  try {
    const routine = await generateDailyRoutineWithGemini(profile, safeAqi);
    await saveSessionRoutine(sessionId, routine);
    return attachSessionCookie(NextResponse.json({ routine }), sessionId, isNew);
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

  let body: { itemId?: unknown; completed?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  const itemId = sanitizeText(body.itemId, 80);
  if (!itemId) {
    return NextResponse.json({ error: 'itemId is required.' }, { status: 400 });
  }

  routine.items = routine.items.map((item) =>
    item.id === itemId ? { ...item, completed: Boolean(body.completed) } : item
  );
  await saveSessionRoutine(sessionId, routine);
  return NextResponse.json({ routine });
}
