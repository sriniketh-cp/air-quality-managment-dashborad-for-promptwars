'use client';

import {
  AlertTriangle,
  Clock,
  Info,
  MapPin,
  RefreshCw,
  ShieldAlert,
  Wind,
} from 'lucide-react';
import { AqiTrendChart } from '@/components/AqiTrendChart';
import { LocationSearchBox } from '@/components/LocationSearchBox';
import type { AqiScale, AqiSnapshot } from '@/types/breathewise';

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
  const pollutantsList = aqi
    ? [
        { name: 'PM2.5', value: aqi.pollutants.pm25, unit: 'µg/m³', desc: 'Fine particles' },
        { name: 'PM10', value: aqi.pollutants.pm10, unit: 'µg/m³', desc: 'Coarse dust' },
        { name: 'NO2', value: aqi.pollutants.no2, unit: 'µg/m³', desc: 'Traffic & fuel gas' },
        { name: 'SO2', value: aqi.pollutants.so2, unit: 'µg/m³', desc: 'Sulfur dioxide' },
        {
          name: 'CO',
          value:
            aqi.pollutants.co !== null
              ? Math.round((aqi.pollutants.co / 1000) * 100) / 100
              : null,
          unit: 'mg/m³',
          desc: 'Carbon monoxide',
        },
        { name: 'O3', value: aqi.pollutants.o3, unit: 'µg/m³', desc: 'Ground-level ozone' },
      ]
    : [];

  return (
    <section aria-labelledby="aqi-heading" className="space-y-6">
      {/* Location & Scale Bar */}
      <div className="rounded-2xl border border-emerald-100 bg-white p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex-1">
            <LocationSearchBox
              inputId="dashboard-loc-search"
              label="Search city or locality for air quality"
              srOnlyLabel
              buttonText="Check"
              actionText="Load AQI"
              onSelect={(r) => {
                const label = `${r.name}${r.admin1 ? `, ${r.admin1}` : ''}, ${r.country}`;
                onSelectLocation(r.latitude, r.longitude, label);
              }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-700">Index Standard:</span>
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
              <h2 id="aqi-heading" className="text-lg font-bold text-amber-950">
                Live Air Quality Data Unavailable
              </h2>
              <p className="mt-1 text-sm text-amber-900">{error}</p>
              <p className="mt-2 text-xs text-amber-900">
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
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider opacity-90">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{aqi.locationLabel}</span>
                  </div>
                  <h2 id="aqi-heading" className="mt-1 text-xl font-bold sm:text-2xl">
                    {aqi.category.label} Air Quality
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-current/25 bg-white/80 px-3 py-1 text-xs font-extrabold tracking-wide">
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                  {aqi.category.badgeText}
                </span>
              </div>

              <div className="mt-6 flex flex-wrap items-end gap-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider opacity-85">
                    {aqi.category.scaleName}
                  </p>
                  <p className="text-5xl font-black tracking-tight sm:text-6xl">
                    {aqi.indexValue !== null ? aqi.indexValue : 'N/A'}
                  </p>
                  <p className="mt-1 text-xs font-medium opacity-85">
                    Category range: {aqi.category.rangeText}
                    {aqi.dominantPollutant ? ` • Dominant: ${aqi.dominantPollutant}` : ''}
                  </p>
                </div>

                <div className="flex-1 min-w-[200px] rounded-xl bg-white/80 p-3.5 text-xs sm:text-sm text-slate-900 border border-white">
                  <p className="font-semibold">Health &amp; Exposure Summary</p>
                  <p className="mt-1 text-slate-700 leading-relaxed">{aqi.category.shortAdvice}</p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-current/15 pt-3 text-xs opacity-90">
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
                  <span className="text-xs font-bold uppercase tracking-wider text-teal-800">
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
            <h3 className="text-base font-bold text-slate-900">Pollutant Concentrations</h3>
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
          <AqiTrendChart aqi={aqi} scale={scale} />
        </>
      )}
    </section>
  );
}
