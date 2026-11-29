'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  MapPin,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { BreatheWiseLogo } from '@/components/BreatheWiseLogo';
import type {
  AqiScale,
  CommuteMode,
  CookingFuel,
  GeoLocationResult,
  HouseholdProfile,
  VentilationCondition,
} from '@/types/breathewise';

const QUICK_CITIES: Array<{
  city: string;
  country: string;
  lat: number;
  lon: number;
  scale: AqiScale;
}> = [
  { city: 'New Delhi', country: 'India', lat: 28.6139, lon: 77.209, scale: 'IN_NAQI' },
  { city: 'Mumbai', country: 'India', lat: 19.076, lon: 72.8777, scale: 'IN_NAQI' },
  { city: 'Bengaluru', country: 'India', lat: 12.9716, lon: 77.5946, scale: 'IN_NAQI' },
  { city: 'Kolkata', country: 'India', lat: 22.5726, lon: 88.3639, scale: 'IN_NAQI' },
  { city: 'London', country: 'United Kingdom', lat: 51.5072, lon: -0.1276, scale: 'US_EPA' },
  { city: 'Singapore', country: 'Singapore', lat: 1.3521, lon: 103.8198, scale: 'US_EPA' },
];

const LIFESTYLE_OPTIONS = [
  'Morning walker / jogger',
  'School-going children',
  'Work from home',
  'Zero-cost solutions preferred',
  'Eco-conscious / low-waste',
  'Apartment / RWA resident',
];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GeoLocationResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [city, setCity] = useState('New Delhi');
  const [locality, setLocality] = useState('');
  const [country, setCountry] = useState('India');
  const [latitude, setLatitude] = useState(28.6139);
  const [longitude, setLongitude] = useState(77.209);
  const [aqiScalePreference, setAqiScalePreference] = useState<AqiScale>('IN_NAQI');

  const [householdSize, setHouseholdSize] = useState(3);
  const [hasChildren, setHasChildren] = useState(false);
  const [hasElderly, setHasElderly] = useState(false);
  const [commuteMode, setCommuteMode] = useState<CommuteMode>('public_transit');
  const [outdoorMinutesPerDay, setOutdoorMinutesPerDay] = useState(45);

  const [cookingFuel, setCookingFuel] = useState<CookingFuel>('lpg');
  const [ventilationCondition, setVentilationCondition] =
    useState<VentilationCondition>('cross_ventilation');
  const [hasAirPurifier, setHasAirPurifier] = useState(false);
  const [monthlyBudgetInr, setMonthlyBudgetInr] = useState(500);
  const [lifestylePreferences, setLifestylePreferences] = useState<string[]>([]);

  useEffect(() => {
    fetch('/api/profile')
      .then((r) => r.json())
      .then((data: { profile?: HouseholdProfile | null }) => {
        if (data.profile) {
          const p = data.profile;
          setCity(p.city);
          setLocality(p.locality);
          setCountry(p.country);
          setLatitude(p.latitude);
          setLongitude(p.longitude);
          setAqiScalePreference(p.aqiScalePreference);
          setHouseholdSize(p.householdSize);
          setHasChildren(p.hasChildren);
          setHasElderly(p.hasElderly);
          setCommuteMode(p.commuteMode);
          setOutdoorMinutesPerDay(p.outdoorMinutesPerDay);
          setCookingFuel(p.cookingFuel);
          setVentilationCondition(p.ventilationCondition);
          setHasAirPurifier(p.hasAirPurifier);
          setMonthlyBudgetInr(p.monthlyBudgetInr);
          setLifestylePreferences(p.lifestylePreferences);
        }
      })
      .catch(() => {});
  }, []);

  async function handleCitySearch() {
    if (searchQuery.trim().length < 2) return;
    setSearching(true);
    setError(null);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(searchQuery.trim())}`);
      const data = (await res.json()) as { results?: GeoLocationResult[]; error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Could not search locations.');
        setSearchResults([]);
      } else {
        setSearchResults(data.results ?? []);
      }
    } catch {
      setError('Location search failed. You can pick a quick city below.');
    } finally {
      setSearching(false);
    }
  }

  function selectGeoResult(r: GeoLocationResult) {
    setCity(r.name);
    setCountry(r.country);
    setLatitude(r.latitude);
    setLongitude(r.longitude);
    setAqiScalePreference(r.country.toLowerCase() === 'india' ? 'IN_NAQI' : 'US_EPA');
    setSearchResults([]);
    setSearchQuery('');
  }

  function toggleLifestyle(option: string) {
    setLifestylePreferences((prev) =>
      prev.includes(option) ? prev.filter((item) => item !== option) : [...prev, option]
    );
  }

  async function handleSubmit() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          city,
          locality,
          country,
          latitude,
          longitude,
          aqiScalePreference,
          householdSize,
          hasChildren,
          hasElderly,
          commuteMode,
          outdoorMinutesPerDay,
          cookingFuel,
          ventilationCondition,
          hasAirPurifier,
          monthlyBudgetInr,
          lifestylePreferences,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Could not save profile.');
        setSaving(false);
        return;
      }
      router.push('/app');
    } catch {
      setError('Network error while saving profile.');
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f5fbf8] flex flex-col">
      <header className="border-b border-emerald-100 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5 sm:px-6">
          <BreatheWiseLogo />
          <Link
            href="/app"
            className="text-sm font-medium text-teal-800 hover:text-teal-950 underline-offset-4 hover:underline"
          >
            Skip to Dashboard →
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
        <div className="rounded-3xl border border-emerald-100 bg-white p-6 sm:p-8 shadow-sm">
          {/* Progress */}
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                Step {step} of 3
              </p>
              <h1 className="text-xl font-bold text-slate-900 sm:text-2xl mt-0.5">
                {step === 1 && 'Where is your household located?'}
                {step === 2 && 'Household members & daily commute'}
                {step === 3 && 'Home ventilation, cooking & budget'}
              </h1>
            </div>
            <div className="flex gap-1.5" aria-label={`Onboarding progress: step ${step} of 3`}>
              {[1, 2, 3].map((n) => (
                <span
                  key={n}
                  className={`h-2.5 w-8 rounded-full transition-colors ${
                    n <= step ? 'bg-emerald-600' : 'bg-slate-200'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-950 border border-emerald-100">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700 mt-0.5" aria-hidden="true" />
            <span>
              <strong>Privacy-first:</strong> We do not ask for your name, email, phone, or street
              address. All questions except your city are optional.
            </span>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
            >
              {error}
            </div>
          )}

          {/* Step 1: Location */}
          {step === 1 && (
            <div className="mt-6 space-y-5">
              <div>
                <label htmlFor="city-search" className="block text-sm font-semibold text-slate-800">
                  Search your city (India or International)
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    id="city-search"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleCitySearch();
                      }
                    }}
                    placeholder="e.g., Gurugram, Pune, Patna, London..."
                    className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600"
                  />
                  <button
                    type="button"
                    onClick={handleCitySearch}
                    disabled={searching}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
                  >
                    {searching ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Search className="h-4 w-4" aria-hidden="true" />
                    )}
                    Search
                  </button>
                </div>

                {searchResults.length > 0 && (
                  <ul
                    aria-label="City search results"
                    className="mt-2 divide-y divide-slate-100 rounded-xl border border-emerald-200 bg-emerald-50/40"
                  >
                    {searchResults.map((r) => (
                      <li key={r.id}>
                        <button
                          type="button"
                          onClick={() => selectGeoResult(r)}
                          className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm hover:bg-emerald-100/60"
                        >
                          <span className="font-medium text-slate-900">
                            {r.name}
                            {r.admin1 ? `, ${r.admin1}` : ''} — {r.country}
                          </span>
                          <span className="text-xs text-teal-700 font-semibold">Select</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Quick Select
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {QUICK_CITIES.map((preset) => (
                    <button
                      key={preset.city}
                      type="button"
                      onClick={() => {
                        setCity(preset.city);
                        setCountry(preset.country);
                        setLatitude(preset.lat);
                        setLongitude(preset.lon);
                        setAqiScalePreference(preset.scale);
                      }}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        city === preset.city
                          ? 'border-emerald-700 bg-emerald-700 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-emerald-50'
                      }`}
                    >
                      {preset.city}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-4 flex items-center gap-3">
                <MapPin className="h-5 w-5 text-teal-700 shrink-0" aria-hidden="true" />
                <div className="text-sm">
                  <p className="font-semibold text-slate-900">
                    Selected: {city}, {country}
                  </p>
                  <p className="text-xs text-slate-600">
                    Coordinates: {latitude.toFixed(3)}, {longitude.toFixed(3)}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="locality" className="block text-sm font-semibold text-slate-800">
                    Neighborhood / Locality (Optional)
                  </label>
                  <input
                    id="locality"
                    type="text"
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                    placeholder="e.g., Indiranagar, Rohini, Bandra"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="aqi-scale" className="block text-sm font-semibold text-slate-800">
                    Preferred AQI Standard
                  </label>
                  <select
                    id="aqi-scale"
                    value={aqiScalePreference}
                    onChange={(e) => setAqiScalePreference(e.target.value as AqiScale)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                  >
                    <option value="IN_NAQI">India CPCB NAQI (0–500)</option>
                    <option value="US_EPA">US EPA AQI (0–500)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Household & Commute */}
          {step === 2 && (
            <div className="mt-6 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="household-size"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Household Size
                  </label>
                  <input
                    id="household-size"
                    type="number"
                    min={1}
                    max={20}
                    value={householdSize}
                    onChange={(e) => setHouseholdSize(Number(e.target.value) || 1)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="outdoor-mins"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Typical Outdoor Time (minutes/day)
                  </label>
                  <input
                    id="outdoor-mins"
                    type="number"
                    min={0}
                    max={720}
                    step={15}
                    value={outdoorMinutesPerDay}
                    onChange={(e) => setOutdoorMinutesPerDay(Number(e.target.value) || 0)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <fieldset className="space-y-2.5">
                <legend className="text-sm font-semibold text-slate-800">
                  Sensitive Family Members (Optional)
                </legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-3.5 cursor-pointer hover:bg-emerald-50/40">
                    <input
                      type="checkbox"
                      checked={hasChildren}
                      onChange={(e) => setHasChildren(e.target.checked)}
                      className="h-4 w-4 rounded text-emerald-700"
                    />
                    <span className="text-sm text-slate-800">Children under 14 at home</span>
                  </label>
                  <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-3.5 cursor-pointer hover:bg-emerald-50/40">
                    <input
                      type="checkbox"
                      checked={hasElderly}
                      onChange={(e) => setHasElderly(e.target.checked)}
                      className="h-4 w-4 rounded text-emerald-700"
                    />
                    <span className="text-sm text-slate-800">Elderly adults (60+) at home</span>
                  </label>
                </div>
              </fieldset>

              <div>
                <label htmlFor="commute-mode" className="block text-sm font-semibold text-slate-800">
                  Primary Daily Commuting Method
                </label>
                <select
                  id="commute-mode"
                  value={commuteMode}
                  onChange={(e) => setCommuteMode(e.target.value as CommuteMode)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                >
                  <option value="public_transit">Metro / Bus / Local Train</option>
                  <option value="two_wheeler">Two-Wheeler (Scooter / Motorcycle)</option>
                  <option value="car">Private Car</option>
                  <option value="carpool">Carpool / Shared Cab</option>
                  <option value="walk_cycle">Walking / Cycling</option>
                  <option value="wfh">Work / Study from Home</option>
                </select>
              </div>
            </div>
          )}

          {/* Step 3: Home Environment & Budget */}
          {step === 3 && (
            <div className="mt-6 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="cooking-fuel" className="block text-sm font-semibold text-slate-800">
                    Primary Cooking Fuel
                  </label>
                  <select
                    id="cooking-fuel"
                    value={cookingFuel}
                    onChange={(e) => setCookingFuel(e.target.value as CookingFuel)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                  >
                    <option value="lpg">LPG Cylinder</option>
                    <option value="piped_gas">Piped Natural Gas (PNG)</option>
                    <option value="induction_electric">Induction / Electric</option>
                    <option value="mixed">Mixed (Gas + Induction)</option>
                    <option value="biomass_wood">Biomass / Wood / Coal</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="ventilation" className="block text-sm font-semibold text-slate-800">
                    Home Ventilation Setup
                  </label>
                  <select
                    id="ventilation"
                    value={ventilationCondition}
                    onChange={(e) =>
                      setVentilationCondition(e.target.value as VentilationCondition)
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                  >
                    <option value="cross_ventilation">Good Cross-Ventilation Windows</option>
                    <option value="exhaust_fan">Kitchen Chimney / Exhaust Fan</option>
                    <option value="limited_windows">Limited Windows / Single-Side</option>
                    <option value="ac_sealed">Mostly Sealed / AC Rooms</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-3.5 cursor-pointer hover:bg-emerald-50/40">
                  <input
                    type="checkbox"
                    checked={hasAirPurifier}
                    onChange={(e) => setHasAirPurifier(e.target.checked)}
                    className="h-4 w-4 rounded text-emerald-700"
                  />
                  <span className="text-sm font-medium text-slate-800">
                    We already own a HEPA air purifier
                  </span>
                </label>

                <div>
                  <label htmlFor="budget-inr" className="block text-sm font-semibold text-slate-800">
                    Monthly Air-Quality Budget (₹ INR equiv.)
                  </label>
                  <select
                    id="budget-inr"
                    value={monthlyBudgetInr}
                    onChange={(e) => setMonthlyBudgetInr(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                  >
                    <option value={0}>₹0 — Zero-cost habits only</option>
                    <option value={500}>Up to ₹500 / month (Low-cost)</option>
                    <option value={2500}>Up to ₹2,500 / month (Moderate)</option>
                    <option value={8000}>₹8,000+ / month (Flexible)</option>
                  </select>
                </div>
              </div>

              <fieldset>
                <legend className="text-sm font-semibold text-slate-800">
                  Lifestyle Preferences (Optional)
                </legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {LIFESTYLE_OPTIONS.map((opt) => {
                    const active = lifestylePreferences.includes(opt);
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => toggleLifestyle(opt)}
                        aria-pressed={active}
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? 'border-teal-700 bg-teal-700 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-teal-50'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back
              </button>
            ) : (
              <Link
                href="/"
                className="text-sm font-medium text-slate-600 hover:text-slate-900"
              >
                ← Back to Home
              </Link>
            )}

            <div className="flex items-center gap-2.5">
              {step < 3 ? (
                <>
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={saving}
                    className="rounded-xl px-3.5 py-2.5 text-sm font-medium text-teal-800 hover:bg-teal-50"
                  >
                    Skip Optional &amp; Finish
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
                  >
                    Next
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  )}
                  Save Profile &amp; Open Dashboard
                </button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
