'use client';

import { ArrowRightLeft, CheckCircle2, Leaf, PlusCircle } from 'lucide-react';
import { getPersonalizedAlternatives } from '@/lib/data/sustainable-alternatives';
import type { HouseholdProfile } from '@/types/breathewise';

export function SustainableSwapsPanel({
  profile,
  onLogPreset,
  loggingPresetId,
}: {
  profile: HouseholdProfile | null;
  onLogPreset: (presetId: string) => void;
  loggingPresetId: string | null;
}) {
  const alternatives = getPersonalizedAlternatives(profile ?? undefined);

  const presetMap: Record<string, string> = {
    'swap-metro-bus': 'metro_instead_of_car',
    'swap-carpool': 'carpool_commute',
    'swap-combine-errands': 'combined_errands',
    'swap-active-low-aqi': 'walk_cycle_errand',
    'swap-energy-efficiency': 'energy_ac_24',
    'swap-waste-segregation': 'no_waste_burning',
  };

  return (
    <section aria-labelledby="swaps-heading" className="space-y-6">
      <div className="rounded-2xl border border-emerald-100 bg-white p-5 sm:p-6 shadow-xs">
        <h2 id="swaps-heading" className="inline-flex items-center gap-2 text-lg font-bold text-slate-900">
          <Leaf className="h-5 w-5 text-emerald-700" aria-hidden="true" />
          Sustainable Alternatives Engine
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          Practical low-emission swaps prioritized for{' '}
          {profile?.commuteMode ? `your ${profile.commuteMode.replace('_', ' ')} commute` : 'urban households'}{' '}
          with documented emission factors.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {alternatives.map((alt) => {
          const presetId = presetMap[alt.id];
          const isMatch =
            profile?.commuteMode && alt.relevantCommuteModes?.includes(profile.commuteMode);

          return (
            <article
              key={alt.id}
              className={`rounded-2xl border bg-white p-5 shadow-xs flex flex-col justify-between space-y-4 ${
                isMatch ? 'border-teal-300 ring-1 ring-teal-200' : 'border-emerald-100'
              }`}
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-md bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900 border border-emerald-200">
                    {alt.category}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {isMatch && (
                      <span className="rounded-md bg-teal-700 px-2 py-0.5 text-[11px] font-bold text-white">
                        Tailored to Your Commute
                      </span>
                    )}
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                      {alt.budgetFit}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl bg-[#f5fbf8] p-3 border border-emerald-100 text-xs space-y-1">
                  <p className="text-slate-600">
                    <strong>Instead of:</strong> {alt.currentHabit}
                  </p>
                  <p className="font-bold text-emerald-900 flex items-center gap-1.5 text-sm">
                    <ArrowRightLeft className="h-3.5 w-3.5 shrink-0 text-teal-700" aria-hidden="true" />
                    {alt.sustainableSwap}
                  </p>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed">
                  <strong>Practical tip:</strong> {alt.practicalTip}
                </p>
              </div>

              <div className="space-y-2.5 border-t border-slate-100 pt-3">
                <div className="text-xs">
                  <p className="font-bold text-teal-800 flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {alt.estimatedCo2Avoided}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">{alt.emissionFactorNote}</p>
                </div>

                {presetId && (
                  <button
                    type="button"
                    onClick={() => onLogPreset(presetId)}
                    disabled={loggingPresetId === presetId}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 disabled:opacity-60"
                  >
                    <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    {loggingPresetId === presetId ? 'Logging...' : 'Log This Action Today'}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
