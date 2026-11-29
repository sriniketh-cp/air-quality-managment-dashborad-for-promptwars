'use client';

import { useState } from 'react';
import {
  Award,
  BarChart3,
  CheckCircle2,
  Info,
  Plus,
  Share2,
  Users,
} from 'lucide-react';
import { IMPACT_PRESETS, type ImpactSummary } from '@/lib/impact';
import type { CommunityChallenge, ImpactAction } from '@/types/breathewise';

export function ImpactCommunityPanel({
  actions,
  summary,
  challenges,
  onLogPreset,
  loggingPresetId,
  onChallengeAction,
}: {
  actions: ImpactAction[];
  summary: ImpactSummary;
  challenges: CommunityChallenge[];
  onLogPreset: (presetId: string) => void;
  loggingPresetId: string | null;
  onChallengeAction: (challengeId: string, action: 'join' | 'increment') => Promise<void>;
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const categoryTotals = [
    {
      label: 'Commute',
      kg: actions
        .filter((a) => a.category === 'commute')
        .reduce((s, a) => s + a.co2AvoidedKg, 0),
    },
    {
      label: 'Errands',
      kg: actions
        .filter((a) => a.category === 'errands')
        .reduce((s, a) => s + a.co2AvoidedKg, 0),
    },
    {
      label: 'Energy',
      kg: actions
        .filter((a) => a.category === 'energy')
        .reduce((s, a) => s + a.co2AvoidedKg, 0),
    },
    {
      label: 'Waste',
      kg: actions
        .filter((a) => a.category === 'waste')
        .reduce((s, a) => s + a.co2AvoidedKg, 0),
    },
    {
      label: 'Indoor',
      kg: actions
        .filter((a) => a.category === 'indoor')
        .reduce((s, a) => s + a.co2AvoidedKg, 0),
    },
  ];
  const maxCatKg = Math.max(1, ...categoryTotals.map((c) => c.kg));

  async function shareChallenge(c: CommunityChallenge) {
    const text = `I'm participating in "${c.title}" on BreatheWise (${c.userProgress}/${c.targetActions} actions completed)!`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(c.id);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      // Clipboard unavailable
    }
  }

  return (
    <div className="space-y-8">
      {/* Environmental Impact Tracker */}
      <section aria-labelledby="impact-heading" className="space-y-5">
        <div className="rounded-2xl border border-emerald-100 bg-white p-5 sm:p-6 shadow-xs">
          <h2 id="impact-heading" className="inline-flex items-center gap-2 text-lg font-bold text-slate-900">
            <BarChart3 className="h-5 w-5 text-emerald-700" aria-hidden="true" />
            Environmental Impact Tracker
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Log low-emission habits to estimate CO2 avoided, vehicle trips saved, and energy
            conserved.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-emerald-50 p-4 border border-emerald-200">
              <p className="text-xs font-semibold text-emerald-900">Individual CO2 Avoided (Est.)</p>
              <p className="mt-1 text-2xl font-extrabold text-emerald-950">
                {summary.totalCo2AvoidedKg} kg
              </p>
              <p className="text-[11px] text-emerald-800">
                Across {summary.completedActionsCount} logged actions
              </p>
            </div>
            <div className="rounded-xl bg-teal-50 p-4 border border-teal-200">
              <p className="text-xs font-semibold text-teal-900">Projected Household / Month</p>
              <p className="mt-1 text-2xl font-extrabold text-teal-950">
                {summary.householdEstimatedMonthlyKg} kg
              </p>
              <p className="text-[11px] text-teal-800">If current pace continues</p>
            </div>
            <div className="rounded-xl bg-sky-50 p-4 border border-sky-200">
              <p className="text-xs font-semibold text-sky-900">Vehicle Trips Avoided</p>
              <p className="mt-1 text-2xl font-extrabold text-sky-950">
                {summary.totalTripsAvoided}
              </p>
              <p className="text-[11px] text-sky-800">Transit, carpool, walk/cycle &amp; batched</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4 border border-slate-200">
              <p className="text-xs font-semibold text-slate-700">Energy Saved</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">
                {summary.totalEnergySavedKwh} kWh
              </p>
              <p className="text-[11px] text-slate-600">Household electricity savings</p>
            </div>
          </div>

          {/* Transparent Disclaimer */}
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50/60 p-3.5 text-xs text-sky-950">
            <Info className="h-4 w-4 shrink-0 text-sky-700 mt-0.5" aria-hidden="true" />
            <span>{summary.disclaimer}</span>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Quick Log */}
          <div className="lg:col-span-7 rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900">Log a Low-Emission Action</h3>
            <div className="mt-3 space-y-2.5">
              {IMPACT_PRESETS.map((preset) => (
                <div
                  key={preset.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 hover:bg-[#f7fcf9]"
                >
                  <div className="flex-1 min-w-[200px]">
                    <p className="text-xs font-semibold text-slate-900">{preset.label}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      ~{preset.co2AvoidedKg} kg CO2 • {preset.assumptionNote}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onLogPreset(preset.id)}
                    disabled={loggingPresetId === preset.id}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Log
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Category Breakdown Chart */}
          <div className="lg:col-span-5 rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900">CO2 Avoided by Category</h3>
            <div className="space-y-3" aria-label="CO2 avoided breakdown by category">
              {categoryTotals.map((cat) => {
                const pct = Math.round((cat.kg / maxCatKg) * 100);
                return (
                  <div key={cat.label}>
                    <div className="flex justify-between text-xs font-medium text-slate-700">
                      <span>{cat.label}</span>
                      <span className="font-bold">{Math.round(cat.kg * 100) / 100} kg</span>
                    </div>
                    <div className="mt-1 h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-teal-600 transition-all"
                        style={{ width: `${Math.max(cat.kg > 0 ? 6 : 0, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-slate-100 pt-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Recent Logged Actions
              </h4>
              {actions.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">
                  No actions logged yet. Click &quot;Log&quot; on any habit to start tracking.
                </p>
              ) : (
                <ul className="mt-2 space-y-1.5 max-h-44 overflow-y-auto text-xs text-slate-700">
                  {actions.slice(0, 8).map((act) => (
                    <li key={act.id} className="flex items-center justify-between gap-2">
                      <span className="truncate">{act.label}</span>
                      <span className="shrink-0 font-semibold text-emerald-800">
                        +{act.co2AvoidedKg} kg
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Community Challenges */}
      <section aria-labelledby="community-heading" className="space-y-4">
        <div className="rounded-2xl border border-emerald-100 bg-white p-5 sm:p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="community-heading" className="inline-flex items-center gap-2 text-lg font-bold text-slate-900">
                <Users className="h-5 w-5 text-teal-700" aria-hidden="true" />
                Privacy-Conscious Community Challenges
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Join weekly clean-air goals and view anonymized community participation—your
                household location is never shared.
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {challenges.map((c) => {
            const pct = Math.min(100, Math.round((c.userProgress / c.targetActions) * 100));
            const completed = c.userProgress >= c.targetActions;
            return (
              <article
                key={c.id}
                className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="rounded-md bg-teal-50 px-2 py-0.5 text-teal-800 border border-teal-200">
                      {c.category} • {c.durationDays} Days
                    </span>
                    <span className="text-slate-600">{c.participantsCount} households joined</span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900">{c.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{c.description}</p>

                  <div className="pt-1">
                    <div className="flex justify-between text-xs font-semibold text-slate-700">
                      <span>Your Progress</span>
                      <span>
                        {c.userProgress} / {c.targetActions}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          completed ? 'bg-emerald-600' : 'bg-teal-600'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-500">
                      Anonymized community completions: <strong>{c.communityCompletions}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                  {!c.userJoined ? (
                    <button
                      type="button"
                      onClick={() => onChallengeAction(c.id, 'join')}
                      className="flex-1 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                    >
                      Join Challenge
                    </button>
                  ) : completed ? (
                    <span className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 border border-emerald-200">
                      <Award className="h-4 w-4" aria-hidden="true" />
                      Completed!
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onChallengeAction(c.id, 'increment')}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Log Day / Action
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => shareChallenge(c)}
                    aria-label={`Copy shareable achievement for ${c.title}`}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {copiedId === c.id ? 'Copied' : 'Share'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
