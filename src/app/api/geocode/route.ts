import { NextRequest, NextResponse } from 'next/server';
import { getCached, setCached } from '@/lib/server/cache';
import type { GeoLocationResult } from '@/types/breathewise';

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q')?.trim() ?? '';
  if (q.length < 2 || q.length > 80) {
    return NextResponse.json(
      { error: 'Please enter between 2 and 80 characters for location search.' },
      { status: 400 }
    );
  }

  const cacheKey = `geo:${q.toLowerCase()}`;
  const cached = getCached<GeoLocationResult[]>(cacheKey);
  if (cached) {
    return NextResponse.json({ results: cached, cached: true });
  }

  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      q
    )}&count=6&language=en&format=json`;
    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) {
      return NextResponse.json(
        { error: 'Geocoding service temporarily unavailable.', results: [] },
        { status: 502 }
      );
    }

    const data = (await res.json()) as { results?: GeoLocationResult[] };
    const results = (data.results ?? []).map((r) => ({
      id: r.id,
      name: r.name,
      admin1: r.admin1,
      country: r.country,
      latitude: r.latitude,
      longitude: r.longitude,
      timezone: r.timezone,
    }));

    setCached(cacheKey, results, 60 * 60 * 1000);
    return NextResponse.json({ results, cached: false });
  } catch {
    return NextResponse.json(
      { error: 'Could not reach location search service.', results: [] },
      { status: 503 }
    );
  }
}
