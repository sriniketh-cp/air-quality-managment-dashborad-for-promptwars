import { NextRequest, NextResponse } from 'next/server';
import { askBreatheWiseAi, GeminiUnavailableError } from '@/lib/server/gemini';
import { attachSessionCookie, getClientRateLimitKey } from '@/lib/server/http';
import { checkRateLimit } from '@/lib/server/rate-limit';
import { getOrCreateSessionId, getSessionProfile } from '@/lib/server/store';
import {
  sanitizeAqiContext,
  sanitizePartialProfile,
  sanitizeText,
} from '@/lib/server/validation';

export async function POST(req: NextRequest) {
  const { sessionId, isNew } = await getOrCreateSessionId();

  const rate = checkRateLimit(
    getClientRateLimitKey(req, 'ai-chat', sessionId),
    10,
    60_000
  );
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
    aqi?: unknown;
    profileOverride?: unknown;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request.' }, { status: 400 });
  }

  const question = sanitizeText(body.question, 500);
  if (question.length < 3) {
    return NextResponse.json(
      { error: 'Please enter a question of at least 3 characters.' },
      { status: 400 }
    );
  }

  const savedProfile = await getSessionProfile(sessionId);
  const profile = savedProfile ?? sanitizePartialProfile(body.profileOverride);
  const safeAqi = sanitizeAqiContext(body.aqi);

  try {
    const answer = await askBreatheWiseAi(question, profile, safeAqi);
    return attachSessionCookie(NextResponse.json({ answer }), sessionId, isNew);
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
