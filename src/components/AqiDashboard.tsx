'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Clock,
  Info,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  ShieldAlert,
  Wind,
} from 'lucide-react';
import type { AqiScale, AqiSnapshot, GeoLocationResult } from '@/types/breathewise';

interface AqiDashboardProps {
  aqi: AqiSnapshot | null;
  loading: boolean;
  error: string | null;
  scale: AqiScale;
  onScaleChange: (scale: AqiScale) => void;
  onSelectLocation: (lat: number, lon: number, label: string) => void;
  onRetry: () => void;
  onLoadDemo: () => void;
}

export function AqiDashboard({
  aqi,
  loading,
  error,
  scale,
  onScaleChange,
  onSelectLocation,
  onRetry,
  onLoadDemo,
}: AqiDashboardProps) {
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<GeoLocationResult[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [trendMode, setTrendMode] = useState<'24h' | '7d'>('24h');
  const [showTable, setShowTable] = useState(false);

  async function handleSearch() {
    if (query.trim().length < 2) return;
    setSearching(true);
    setSearchError(null);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(query.trim())}`);
      const data = (await res.json()) as { results?: GeoLocationResult[]; error?: string };
      if (!res.ok) {
        setSearchError(data.error ?? 'Location search failed.');
        setResults([]);
      } else {
        setResults(data.results ?? []);
      }
    } catch {
      setSearchError('Could not reach location search service.');
    } finally {
      setSearching(false);
    }
  }

  const pollutantsList = aqi
    ? [
        { name: 'PM2.5', value: aqi.pollutants.pm25, unit: 'µg/m³', desc: 'Fine particles' },
        { name: 'PM10', value: aqi.pollutants.pm10, unit: 'µg/m³', desc: 'Coarse dust' },
        { name: 'NO2', value: aqi.pollutants.no2, unit: 'µg/m³', desc: 'Traffic & fuel gas' },
        { name: 'SO2', value: aqi.pollutants.so2, unit: 'µg/m³', desc: 'Sulfur dioxide' },
        {
          name: 'CO',
          value: aqi.pollutants.co !== null ? Math.round((aqi.pollutants.co / 1000) * 100) / 100 : null,
          unit: 'mg/m³',
          desc: 'Carbon monoxide',
        },
        { name: 'O3', value: aqi.pollutants.o3, unit: 'µg/m³', desc: 'Ground-level ozone' },
      ]
    : [];

  const chartPoints =
    trendMode === '24h'
      ? (aqi?.hourly24h ?? []).map((p) => ({
          label: p.time.slice(11, 16),
          value: scale === 'IN_NAQI' ? p.inNaqi : p.usAqi,
          pm25: p.pm25,
        }))
      : (aqi?.daily7d ?? []).map((d) => ({
          label: d.date.slice(5),
          value: scale === 'IN_NAQI' ? d.maxInNaqi : d.maxUsAqi,
          pm25: d.avgPm25,
        }));

  const maxChartValue = Math.max(
    100,
    ...chartPoints.map((p) => (p.value !== null ? p.value : 0))
  );

  return (
    <section aria-labelledby="aqi-heading" className="space-y-6">
      {/* Location & Scale Bar */}
      <div className="rounded-2xl border border-emerald-100 bg-white p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex-1">
            <label htmlFor="dashboard-loc-search" className="sr-only">
              Search city or locality for air quality
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="dashboard-loc-search"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSearch();
                    }
                  }}
                  placeholder="Enter any city (e.g., Delhi, Mumbai, Bengaluru, London)..."
                  className="w-full rounded-xl border border-slate-300 pl-9 pr-3.5 py-2 text-sm text-slate-900"
                />
              </div>
              <button
                type="button"
                onClick={handleSearch}
                disabled={searching}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
              >
                {searching ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  'Check'
                )}
              </button>
            </div>

            {searchError && (
              <p role="alert" className="mt-2 text-xs text-red-700">
                {searchError}
              </p>
            )}

            {results.length > 0 && (
              <ul className="mt-2 divide-y divide-slate-100 rounded-xl border border-emerald-200 bg-emerald-50/40">
                {results.map((r) => (
                  <li key={r.id}>
                    <button
                      type="button"
                      onClick={() => {
                        const label = `${r.name}${r.admin1 ? `, ${r.admin1}` : ''}, ${r.country}`;
                        onSelectLocation(r.latitude, r.longitude, label);
                        setResults([]);
                        setQuery('');
                      }}
                      className="flex w-full items-center justify-between px-3.5 py-2 text-left text-sm hover:bg-emerald-100/60"
                    >
                      <span>
                        {r.name}
                        {r.admin1 ? `, ${r.admin1}` : ''} — {r.country}
                      </span>
                      <span className="text-xs font-semibold text-teal-800">Load AQI</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-600">Index Standard:</span>
            <div
              role="group"
              aria-label="Select AQI scale"
              className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1"
            >
              <button
                type="button"
                onClick={() => onScaleChange('IN_NAQI')}
                aria-pressed={scale === 'IN_NAQI'}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  scale === 'IN_NAQI'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-white'
                }`}
              >
                India CPCB NAQI
              </button>
              <button
                type="button"
                onClick={() => onScaleChange('US_EPA')}
                aria-pressed={scale === 'US_EPA'}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  scale === 'US_EPA'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-white'
                }`}
              >
                US EPA AQI
              </button>
            </div>
            <button
              type="button"
              onClick={onRetry}
              disabled={loading}
              aria-label="Refresh air quality data"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Loading Skeleton */}
      {loading && !aqi && (
        <div
          aria-busy="true"
          aria-label="Loading air quality data"
          className="grid gap-4 md:grid-cols-3"
        >
          <div className="h-52 animate-pulse rounded-2xl bg-emerald-100/60 md:col-span-2" />
          <div className="h-52 animate-pulse rounded-2xl bg-teal-100/60" />
        </div>
      )}

      {/* Honest Unavailable State */}
      {error && !aqi && (
        <div
          role="alert"
          className="rounded-2xl border border-amber-300 bg-amber-50 p-6 space-y-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-6 w-6 shrink-0 text-amber-800" aria-hidden="true" />
            <div>
              <h2 className="text-lg font-bold text-amber-950">
                Live Air Quality Data Unavailable
              </h2>
              <p className="mt-1 text-sm text-amber-900">{error}</p>
              <p className="mt-2 text-xs text-amber-800">
                BreatheWise never invents live AQI readings. You can retry the live Open-Meteo
                connection or explore the app using clearly labeled sample winter smog demo data.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-900 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-950"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry Live Data
            </button>
            <button
              type="button"
              onClick={onLoadDemo}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400 bg-white px-4 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-100"
            >
              Load Sample Demo Data (Winter Smog)
            </button>
          </div>
        </div>
      )}

      {/* Main Dashboard Content */}
      {aqi && (
        <>
          {aqi.isDemo && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
            >
              <div className="flex items-center gap-2">
                <Info className="h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
                <span>
                  <strong>SAMPLE DEMO DATA ACTIVE:</strong> Showing illustrative winter smog
                  readings for exploration, not a live sensor measurement.
                </span>
              </div>
              <button
                type="button"
                onClick={onRetry}
                className="rounded-lg bg-amber-900 px-3 py-1 text-xs font-semibold text-white hover:bg-amber-950"
              >
                Switch to Live API
              </button>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-12">
            {/* AQI Hero Card */}
            <div
              className={`lg:col-span-7 rounded-2xl border-2 p-6 shadow-xs ${aqi.category.bgClass} ${aqi.category.borderClass} ${aqi.category.textClass}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider opacity-85">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{aqi.locationLabel}</span>
                  </div>
                  <h2 id="aqi-heading" className="mt-1 text-xl font-bold sm:text-2xl">
                    {aqi.category.label} Air Quality
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-current/25 bg-white/75 px-3 py-1 text-xs font-extrabold tracking-wide">
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                  {aqi.category.badgeText}
                </span>
              </div>

              <div className="mt-6 flex flex-wrap items-end gap-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider opacity-80">
                    {aqi.category.scaleName}
                  </p>
                  <p className="text-5xl font-black tracking-tight sm:text-6xl">
                    {aqi.indexValue !== null ? aqi.indexValue : 'N/A'}
                  </p>
                  <p className="mt-1 text-xs font-medium opacity-80">
                    Category range: {aqi.category.rangeText}
                    {aqi.dominantPollutant ? ` • Dominant: ${aqi.dominantPollutant}` : ''}
                  </p>
                </div>

                <div className="flex-1 min-w-[200px] rounded-xl bg-white/70 p-3.5 text-xs sm:text-sm text-slate-900 border border-white">
                  <p className="font-semibold">Health &amp; Exposure Summary</p>
                  <p className="mt-1 text-slate-700 leading-relaxed">{aqi.category.shortAdvice}</p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-current/15 pt-3 text-xs opacity-85">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Updated: {new Date(aqi.timestamp).toLocaleString()} ({aqi.timezone})
                </span>
                <span>Source: {aqi.source}</span>
              </div>
            </div>

            {/* Outdoor Suitability Card */}
            <div className="lg:col-span-5 rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
                    Outdoor Activity Suitability
                  </span>
                  <Wind className="h-5 w-5 text-teal-700" aria-hidden="true" />
                </div>
                <p className="mt-2 text-2xl font-extrabold text-slate-900">
                  {aqi.outdoorSuitability.status}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">
                  {aqi.outdoorSuitability.summary}
                </p>
              </div>

              <div className="mt-5 rounded-xl border border-sky-100 bg-sky-50/70 p-3.5 text-xs text-sky-950">
                <p className="font-bold">Family &amp; Sensitive Groups</p>
                <p className="mt-1 leading-relaxed">{aqi.outdoorSuitability.sensitiveGroupNote}</p>
              </div>
            </div>
          </div>

          {/* Pollutants Grid */}
          <div className="rounded-2xl border border-emerald-100 bg-white p-5 sm:p-6 shadow-xs">
            <h3 className="text-base font-bold text-slate-900">
              Pollutant Concentrations
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Missing or sensor-unavailable pollutants are shown honestly as &quot;Unavailable&quot;.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {pollutantsList.map((p) => (
                <div
                  key={p.name}
                  className="rounded-xl border border-slate-200 bg-[#f9fdfb] p-3.5"
                >
                  <p className="text-xs font-bold text-teal-800">{p.name}</p>
                  <p className="mt-1 text-xl font-extrabold text-slate-900">
                    {p.value !== null ? p.value : 'Unavailable'}
                  </p>
                  <p className="text-[11px] font-medium text-slate-600">
                    {p.value !== null ? p.unit : 'No reading'} • {p.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Trend Chart */}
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
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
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
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {showTable ? 'Hide Table' : 'Accessible Table'}
                </button>
              </div>
            </div>

            {chartPoints.length > 0 ? (
              <div className="mt-5">
                <div className="overflow-x-auto">
                  <svg
                    role="img"
                    aria-label={`${trendMode === '24h' ? '24-hour' : '7-day'} AQI bar chart for ${aqi.locationLabel}`}
                    viewBox="0 0 720 200"
                    className="h-48 w-full min-w-[480px]"
                  >
                    <line x1="36" y1="20" x2="705" y2="20" stroke="#e2e8f0" strokeDasharray="4 4" />
                    <line x1="36" y1="90" x2="705" y2="90" stroke="#e2e8f0" strokeDasharray="4 4" />
                    <line x1="36" y1="160" x2="705" y2="160" stroke="#cbd5e1" />
                    <text x="4" y="24" fontSize="10" fill="#64748b">
                      {maxChartValue}
                    </text>
                    <text x="4" y="94" fontSize="10" fill="#64748b">
                      {Math.round(maxChartValue / 2)}
                    </text>
                    <text x="14" y="164" fontSize="10" fill="#64748b">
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
                              ? '#d97706'
                              : '#0d9488';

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
                      <thead className="bg-slate-50 text-slate-700">
                        <tr>
                          <th className="px-3 py-2 font-semibold">Time / Date</th>
                          <th className="px-3 py-2 font-semibold">AQI</th>
                          <th className="px-3 py-2 font-semibold">PM2.5 (µg/m³)</th>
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
        </>
      )}
    </section>
  );
}
