import { NextRequest, NextResponse } from 'next/server';
import { askBreatheWiseAi } from '@/lib/server/gemini';
import {
  attachSessionCookie,
  getClientRateLimitKey,
  handleAiRouteError,
  parseJsonObject,
} from '@/lib/server/http';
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

  const parsed = await parseJsonObject(req);
  if (!parsed.ok) return parsed.response;

  const question = sanitizeText(parsed.data.question, 500);
  if (question.length < 3) {
    return NextResponse.json(
      { error: 'Please enter a question of at least 3 characters.' },
      { status: 400 }
    );
  }

  const savedProfile = await getSessionProfile(sessionId);
  const profile = savedProfile ?? sanitizePartialProfile(parsed.data.profileOverride);
  const safeAqi = sanitizeAqiContext(parsed.data.aqi);

  try {
    const answer = await askBreatheWiseAi(question, profile, safeAqi);
    return attachSessionCookie(NextResponse.json({ answer }), sessionId, isNew);
  } catch (err) {
    return handleAiRouteError(err, 'Unexpected error while generating AI response.');
  }
}
