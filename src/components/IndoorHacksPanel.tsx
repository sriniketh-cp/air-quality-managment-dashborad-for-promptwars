'use client';

import { useState } from 'react';
import { AlertTriangle, Home, Info } from 'lucide-react';
import { INDOOR_AIR_HACKS, type IndoorAirHack } from '@/lib/data/indoor-hacks';

const CATEGORIES: Array<'All' | IndoorAirHack['category']> = [
  'All',
  'Ventilation',
  'Cooking',
  'Dust & Smoke',
  'Filtration',
  'Maintenance',
];

export function IndoorHacksPanel() {
  const [category, setCategory] = useState<'All' | IndoorAirHack['category']>('All');
  const [freeOnly, setFreeOnly] = useState(false);

  const filtered = INDOOR_AIR_HACKS.filter((hack) => {
    if (category !== 'All' && hack.category !== category) return false;
    if (freeOnly && hack.costCategory !== 'Free') return false;
    return true;
  });

  return (
    <section aria-labelledby="indoor-heading" className="space-y-6">
      <div className="rounded-2xl border border-emerald-100 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="indoor-heading" className="inline-flex items-center gap-2 text-lg font-bold text-slate-900">
              <Home className="h-5 w-5 text-emerald-700" aria-hidden="true" />
              Practical Indoor Air Quality Hacks
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Affordable, evidence-based steps to lower indoor PM2.5, NO2, and dust—with honest
              limitations.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={freeOnly}
              onChange={(e) => setFreeOnly(e.target.checked)}
              className="h-4 w-4 rounded text-emerald-700"
            />
            Zero-cost / Free only
          </label>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter indoor air hacks">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              aria-pressed={category === cat}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                category === cat
                  ? 'bg-emerald-700 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-emerald-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((hack) => (
          <article
            key={hack.id}
            className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-md bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-800 border border-teal-200">
                  {hack.category}
                </span>
                <div className="flex items-center gap-2 text-[11px] font-semibold">
                  <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-900 border border-emerald-200">
                    {hack.costCategory}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-700">
                    {hack.difficulty}
                  </span>
                </div>
              </div>

              <h3 className="text-base font-bold text-slate-900">{hack.title}</h3>

              <div className="text-sm text-slate-700 space-y-2">
                <p>
                  <strong className="text-slate-900">What to do:</strong> {hack.whatToDo}
                </p>
                <p className="text-xs text-slate-600">
                  <strong className="text-slate-800">Why it matters:</strong> {hack.whyItMatters}
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
              <p className="flex items-start gap-1.5 text-emerald-900">
                <Info className="h-4 w-4 shrink-0 text-emerald-700 mt-0.5" aria-hidden="true" />
                <span>
                  <strong>Expected benefit:</strong> {hack.expectedBenefit}
                </span>
              </p>
              <p className="flex items-start gap-1.5 text-amber-950 rounded-xl bg-amber-50/70 p-2.5 border border-amber-200">
                <AlertTriangle
                  className="h-4 w-4 shrink-0 text-amber-700 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  <strong>Limitations:</strong> {hack.limitations}
                </span>
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
