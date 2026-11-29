import { NextResponse, type NextRequest } from 'next/server';
import { GeminiUnavailableError } from '@/lib/server/gemini';
import { SESSION_COOKIE_NAME } from '@/lib/server/store';

export function attachSessionCookie(
  res: NextResponse,
  sessionId: string,
  isNew: boolean
): NextResponse {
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

export async function parseJsonObject(
  req: NextRequest
): Promise<
  { ok: true; data: Record<string, unknown> } | { ok: false; response: NextResponse }
> {
  try {
    const parsed: unknown = await req.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: 'Request body must be a JSON object.' },
          { status: 400 }
        ),
      };
    }
    return { ok: true, data: parsed as Record<string, unknown> };
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 }),
    };
  }
}

export function handleAiRouteError(
  err: unknown,
  fallbackMessage: string
): NextResponse {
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
  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}

export function getClientRateLimitKey(
  req: NextRequest,
  prefix: string,
  sessionId: string
): string {
  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const realIp = req.headers.get('x-real-ip')?.trim();
  const ip = forwarded || realIp || 'local';
  return `${prefix}:${sessionId}:${ip}`;
}

export async function fetchWithTimeout(
  url: string | URL,
  init: RequestInit = {},
  timeoutMs: number = 10_000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}
