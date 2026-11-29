'use client';

import { useState } from 'react';
import {
  AlertCircle,
  CalendarCheck2,
  CheckSquare,
  Loader2,
  RefreshCw,
  Square,
} from 'lucide-react';
import type { AqiSnapshot, DailyRoutinePlan, HouseholdProfile } from '@/types/breathewise';

export function DailyRoutinePanel({
  profile,
  aqi,
  routine,
  onRoutineChange,
}: {
  profile: HouseholdProfile | null;
  aqi: AqiSnapshot | null;
  routine: DailyRoutinePlan | null;
  onRoutineChange: (plan: DailyRoutinePlan) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedAlt, setExpandedAlt] = useState<Record<string, boolean>>({});

  async function generatePlan() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/routine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aqi, profileOverride: profile }),
      });
      const data = (await res.json()) as {
        routine?: DailyRoutinePlan;
        error?: string;
      };
      if (!res.ok || !data.routine) {
        setError(data.error ?? 'Could not generate daily routine.');
      } else {
        onRoutineChange(data.routine);
      }
    } catch {
      setError('Network error while generating your daily routine.');
    } finally {
      setLoading(false);
    }
  }

  async function toggleItem(itemId: string, completed: boolean) {
    if (!routine) return;
    const optimistic: DailyRoutinePlan = {
      ...routine,
      items: routine.items.map((item) =>
        item.id === itemId ? { ...item, completed } : item
      ),
    };
    onRoutineChange(optimistic);

    try {
      await fetch('/api/ai/routine', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId, completed }),
      });
    } catch {
      // Keep optimistic UI state
    }
  }

  const completedCount = routine ? routine.items.filter((i) => i.completed).length : 0;

  return (
    <section aria-labelledby="routine-heading" className="space-y-6">
      <div className="rounded-2xl border border-emerald-100 bg-white p-5 sm:p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="routine-heading" className="inline-flex items-center gap-2 text-lg font-bold text-slate-900">
            <CalendarCheck2 className="h-5 w-5 text-emerald-700" aria-hidden="true" />
            Smart Daily Routine Generator
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            8-part personalized plan covering morning, exercise, commute, errands, cleaning,
            cooking, evening, and nighttime sleep air.
          </p>
        </div>

        <button
          type="button"
          onClick={generatePlan}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          )}
          {routine ? 'Generate New Daily Plan' : 'Generate Personalized Plan'}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 flex items-start gap-2.5"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-amber-800 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold">AI Routine Generator Unavailable</p>
            <p className="mt-1 text-xs leading-relaxed">{error}</p>
          </div>
        </div>
      )}

      {!routine && !loading && !error && (
        <div className="rounded-2xl border border-dashed border-emerald-300 bg-white p-8 text-center">
          <p className="text-sm font-semibold text-slate-800">
            No daily routine generated yet for this session.
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Click &quot;Generate Personalized Plan&quot; above to build an AQI-aware schedule
            tailored to your household.
          </p>
        </div>
      )}

      {routine && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#effaf4] border border-emerald-200 px-4 py-3 text-xs text-emerald-950">
            <span>
              <strong>Context:</strong> {routine.aqiSummary}
            </span>
            <span className="font-bold">
              Completed: {completedCount} / {routine.items.length}
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {routine.items.map((item) => {
              const showAlt = Boolean(expandedAlt[item.id]);
              return (
                <article
                  key={item.id}
                  className={`rounded-2xl border p-5 transition-colors ${
                    item.completed
                      ? 'border-emerald-300 bg-emerald-50/50'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-block rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-teal-800 border border-teal-200">
                        {item.category} • {item.timeSlot}
                      </span>
                      <h3
                        className={`mt-2 text-base font-bold ${
                          item.completed ? 'line-through text-slate-500' : 'text-slate-900'
                        }`}
                      >
                        {item.title}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleItem(item.id, !item.completed)}
                      aria-label={
                        item.completed
                          ? `Mark ${item.title} as incomplete`
                          : `Mark ${item.title} as completed`
                      }
                      className="rounded-lg p-1 text-emerald-700 hover:bg-emerald-100"
                    >
                      {item.completed ? (
                        <CheckSquare className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <Square className="h-5 w-5" aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  <p className="mt-2 text-sm text-slate-700 leading-relaxed">{item.action}</p>

                  <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700">
                    <strong>Why it matters:</strong> {item.whyItMatters}
                  </p>

                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedAlt((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                      }
                      className="text-xs font-semibold text-teal-800 hover:underline"
                    >
                      {showAlt ? 'Hide alternative' : 'View alternative recommendation'}
                    </button>
                    {showAlt && (
                      <p className="mt-1.5 rounded-xl bg-sky-50 px-3 py-2 text-xs text-sky-950 border border-sky-100">
                        <strong>Alternative:</strong> {item.alternative}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
