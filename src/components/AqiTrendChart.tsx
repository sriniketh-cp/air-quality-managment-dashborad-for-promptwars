'use client';

import { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import type { AqiScale, AqiSnapshot } from '@/types/breathewise';

interface AqiTrendChartProps {
  aqi: AqiSnapshot;
  scale: AqiScale;
}

export function AqiTrendChart({ aqi, scale }: AqiTrendChartProps) {
  const [trendMode, setTrendMode] = useState<'24h' | '7d'>('24h');
  const [showTable, setShowTable] = useState(false);

  const chartPoints =
    trendMode === '24h'
      ? aqi.hourly24h.map((p) => ({
          label: p.time.slice(11, 16),
          value: scale === 'IN_NAQI' ? p.inNaqi : p.usAqi,
          pm25: p.pm25,
        }))
      : aqi.daily7d.map((d) => ({
          label: d.date.slice(5),
          value: scale === 'IN_NAQI' ? d.maxInNaqi : d.maxUsAqi,
          pm25: d.avgPm25,
        }));

  const numericValues = chartPoints
    .map((p) => p.value)
    .filter((v): v is number => v !== null);
  const minVal = numericValues.length > 0 ? Math.min(...numericValues) : null;
  const maxVal = numericValues.length > 0 ? Math.max(...numericValues) : null;
  const latestVal =
    chartPoints.length > 0 ? chartPoints[chartPoints.length - 1].value : null;

  const maxChartValue = Math.max(100, ...(numericValues.length > 0 ? numericValues : [100]));

  return (
    <div className="rounded-2xl border border-emerald-100 bg-white p-5 sm:p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="inline-flex items-center gap-2 text-base font-bold text-slate-900">
            <BarChart3 className="h-4 w-4 text-teal-700" aria-hidden="true" />
            Pollution Trend ({scale === 'IN_NAQI' ? 'India NAQI' : 'US EPA AQI'})
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            {trendMode === '24h'
              ? 'Hourly progression over the last 24 hours'
              : 'Daily peak AQI over the last 7 days'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Select trend timeframe"
            className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1"
          >
            <button
              type="button"
              onClick={() => setTrendMode('24h')}
              aria-pressed={trendMode === '24h'}
              className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                trendMode === '24h' ? 'bg-teal-700 text-white' : 'text-slate-700'
              }`}
            >
              24 Hours
            </button>
            <button
              type="button"
              onClick={() => setTrendMode('7d')}
              aria-pressed={trendMode === '7d'}
              className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                trendMode === '7d' ? 'bg-teal-700 text-white' : 'text-slate-700'
              }`}
            >
              7 Days
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowTable((v) => !v)}
            aria-expanded={showTable}
            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {showTable ? 'Hide Table' : 'Accessible Table'}
          </button>
        </div>
      </div>

      {chartPoints.length > 0 ? (
        <div className="mt-5">
          <p id="aqi-chart-summary" className="mb-2 text-xs text-slate-600">
            Summary: {chartPoints.length} data points.{' '}
            {minVal !== null && maxVal !== null
              ? `Range ${minVal} to ${maxVal}, latest ${latestVal ?? 'N/A'}.`
              : 'Numeric values unavailable.'}
          </p>
          <div className="overflow-x-auto">
            <svg
              role="img"
              aria-label={`${trendMode === '24h' ? '24-hour' : '7-day'} AQI bar chart for ${aqi.locationLabel}`}
              aria-describedby="aqi-chart-summary"
              viewBox="0 0 720 200"
              className="h-48 w-full min-w-[480px]"
            >
              <line x1="36" y1="20" x2="705" y2="20" stroke="#e2e8f0" strokeDasharray="4 4" />
              <line x1="36" y1="90" x2="705" y2="90" stroke="#e2e8f0" strokeDasharray="4 4" />
              <line x1="36" y1="160" x2="705" y2="160" stroke="#cbd5e1" />
              <text x="4" y="24" fontSize="10" fill="#475569">
                {maxChartValue}
              </text>
              <text x="4" y="94" fontSize="10" fill="#475569">
                {Math.round(maxChartValue / 2)}
              </text>
              <text x="14" y="164" fontSize="10" fill="#475569">
                0
              </text>

              {chartPoints.map((pt, i) => {
                const slotW = (705 - 42) / chartPoints.length;
                const barW = Math.max(8, Math.min(34, slotW * 0.65));
                const val = pt.value ?? 0;
                const barH = Math.round((val / maxChartValue) * 140);
                const x = 42 + i * slotW + (slotW - barW) / 2;
                const y = 160 - barH;
                const fill =
                  val > 300
                    ? '#b91c1c'
                    : val > 200
                      ? '#c2410c'
                      : val > 100
                        ? '#b45309'
                        : '#0f766e';

                const showLabel =
                  trendMode === '7d' || i % 3 === 0 || i === chartPoints.length - 1;

                return (
                  <g key={`${pt.label}-${i}`}>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={Math.max(2, barH)}
                      rx={4}
                      fill={fill}
                    >
                      <title>
                        {pt.label}: AQI {pt.value ?? 'N/A'} (PM2.5: {pt.pm25 ?? 'N/A'} µg/m³)
                      </title>
                    </rect>
                    {showLabel && (
                      <text
                        x={x + barW / 2}
                        y="180"
                        textAnchor="middle"
                        fontSize="10"
                        fill="#475569"
                      >
                        {pt.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {showTable && (
            <div className="mt-4 max-h-56 overflow-y-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-800">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Time / Date
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      AQI
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      PM2.5 (µg/m³)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {chartPoints.map((pt, i) => (
                    <tr key={`${pt.label}-row-${i}`}>
                      <td className="px-3 py-1.5">{pt.label}</td>
                      <td className="px-3 py-1.5 font-semibold">{pt.value ?? 'N/A'}</td>
                      <td className="px-3 py-1.5">{pt.pm25 ?? 'N/A'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <p className="mt-4 text-sm text-slate-600">
          Historical trend data is not available for this location.
        </p>
      )}
    </div>
  );
}
