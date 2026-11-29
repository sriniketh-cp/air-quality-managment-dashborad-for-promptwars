'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  Activity,
  Bell,
  BrainCircuit,
  CalendarCheck2,
  Home,
  Leaf,
  Settings2,
  Users,
} from 'lucide-react';
import { AqiDashboard } from '@/components/AqiDashboard';
import { BreatheWiseLogo } from '@/components/BreatheWiseLogo';
import {
  buildSmartNotifications,
  NotificationsDrawer,
} from '@/components/NotificationsDrawer';
import {
  ApiClientError,
  fetchAqiSnapshot,
  fetchChallenges,
  fetchImpact,
  fetchProfile,
  fetchRoutine,
  logImpactPreset,
  updateChallenge,
} from '@/lib/api-client';
import { createDemoAqiSnapshot } from '@/lib/aqi';
import type { ImpactSummary } from '@/lib/impact';
import type {
  AqiScale,
  AqiSnapshot,
  CommunityChallenge,
  DailyRoutinePlan,
  HouseholdProfile,
  ImpactAction,
} from '@/types/breathewise';

const TabSkeleton = () => (
  <div
    aria-busy="true"
    aria-label="Loading section"
    className="h-64 animate-pulse rounded-2xl bg-emerald-100/50"
  />
);

const AiAssistantPanel = dynamic(
  () => import('@/components/AiAssistantPanel').then((m) => m.AiAssistantPanel),
  { loading: TabSkeleton }
);
const DailyRoutinePanel = dynamic(
  () => import('@/components/DailyRoutinePanel').then((m) => m.DailyRoutinePanel),
  { loading: TabSkeleton }
);
const IndoorHacksPanel = dynamic(
  () => import('@/components/IndoorHacksPanel').then((m) => m.IndoorHacksPanel),
  { loading: TabSkeleton }
);
const SustainableSwapsPanel = dynamic(
  () => import('@/components/SustainableSwapsPanel').then((m) => m.SustainableSwapsPanel),
  { loading: TabSkeleton }
);
const ImpactCommunityPanel = dynamic(
  () => import('@/components/ImpactCommunityPanel').then((m) => m.ImpactCommunityPanel),
  { loading: TabSkeleton }
);

type TabId = 'aqi' | 'ai' | 'routine' | 'indoor' | 'swaps' | 'impact';

const TABS: Array<{ id: TabId; label: string; icon: typeof Activity }> = [
  { id: 'aqi', label: 'Air Quality', icon: Activity },
  { id: 'ai', label: 'BreatheWise AI', icon: BrainCircuit },
  { id: 'routine', label: 'Daily Routine', icon: CalendarCheck2 },
  { id: 'indoor', label: 'Indoor Hacks', icon: Home },
  { id: 'swaps', label: 'Sustainable Swaps', icon: Leaf },
  { id: 'impact', label: 'Impact & Community', icon: Users },
];

export default function BreatheWiseAppPage() {
  const [activeTab, setActiveTab] = useState<TabId>('aqi');
  const [profile, setProfile] = useState<HouseholdProfile | null>(null);
  const [scale, setScale] = useState<AqiScale>('IN_NAQI');
  const [location, setLocation] = useState<{ lat: number; lon: number; label: string }>({
    lat: 28.6139,
    lon: 77.209,
    label: 'New Delhi, India',
  });

  const [aqi, setAqi] = useState<AqiSnapshot | null>(null);
  const [aqiLoading, setAqiLoading] = useState(true);
  const [aqiError, setAqiError] = useState<string | null>(null);

  const [routine, setRoutine] = useState<DailyRoutinePlan | null>(null);
  const [impactActions, setImpactActions] = useState<ImpactAction[]>([]);
  const [impactSummary, setImpactSummary] = useState<ImpactSummary>({
    totalCo2AvoidedKg: 0,
    totalTripsAvoided: 0,
    totalEnergySavedKwh: 0,
    completedActionsCount: 0,
    householdEstimatedMonthlyKg: 0,
    disclaimer:
      'Estimated CO2 and trip reductions are calculated from documented emission factors and do not directly cause measurable changes in city-wide AQI.',
  });
  const [loggingPresetId, setLoggingPresetId] = useState<string | null>(null);
  const [challenges, setChallenges] = useState<CommunityChallenge[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const aqiAbortRef = useRef<AbortController | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const loadAqi = useCallback(
    async (lat: number, lon: number, label: string, selectedScale: AqiScale) => {
      aqiAbortRef.current?.abort();
      const controller = new AbortController();
      aqiAbortRef.current = controller;

      setAqiLoading(true);
      setAqiError(null);
      try {
        const snapshot = await fetchAqiSnapshot(
          lat,
          lon,
          label,
          selectedScale,
          controller.signal
        );
        setAqi(snapshot);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        setAqi(null);
        setAqiError(
          err instanceof ApiClientError
            ? err.message
            : 'Network error while connecting to Open-Meteo Air Quality API.'
        );
      } finally {
        setAqiLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    let cancelled = false;

    async function init() {
      let initialLat = 28.6139;
      let initialLon = 77.209;
      let initialLabel = 'New Delhi, India';
      let initialScale: AqiScale = 'IN_NAQI';

      try {
        const [prof, rout, imp, chal] = await Promise.all([
          fetchProfile().catch(() => null),
          fetchRoutine().catch(() => null),
          fetchImpact().catch(() => null),
          fetchChallenges().catch(() => []),
        ]);

        if (cancelled) return;

        if (prof) {
          setProfile(prof);
          initialLat = prof.latitude;
          initialLon = prof.longitude;
          initialLabel = `${prof.locality ? prof.locality + ', ' : ''}${prof.city}, ${prof.country}`;
          initialScale = prof.aqiScalePreference;
          setLocation({ lat: initialLat, lon: initialLon, label: initialLabel });
          setScale(initialScale);
        }
        if (rout) setRoutine(rout);
        if (imp) {
          setImpactActions(imp.actions ?? []);
          if (imp.summary) setImpactSummary(imp.summary);
        }
        setChallenges(chal ?? []);
      } catch {
        // Proceed to fetch AQI with defaults
      }

      if (!cancelled) {
        loadAqi(initialLat, initialLon, initialLabel, initialScale);
      }
    }

    init();
    return () => {
      cancelled = true;
      aqiAbortRef.current?.abort();
    };
  }, [loadAqi]);

  function handleScaleChange(newScale: AqiScale) {
    setScale(newScale);
    if (aqi?.isDemo) {
      setAqi(createDemoAqiSnapshot(newScale, profile ?? undefined));
    } else {
      loadAqi(location.lat, location.lon, location.label, newScale);
    }
  }

  function handleSelectLocation(lat: number, lon: number, label: string) {
    setLocation({ lat, lon, label });
    loadAqi(lat, lon, label, scale);
  }

  function handleLoadDemo() {
    setAqiError(null);
    setAqi(createDemoAqiSnapshot(scale, profile ?? undefined));
  }

  async function handleLogPreset(presetId: string) {
    setLoggingPresetId(presetId);
    setActionError(null);
    try {
      const data = await logImpactPreset(presetId);
      setImpactActions(data.actions);
      setImpactSummary(data.summary);
    } catch (err) {
      setActionError(
        err instanceof ApiClientError ? err.message : 'Could not log your action.'
      );
    } finally {
      setLoggingPresetId(null);
    }
  }

  async function handleChallengeAction(challengeId: string, action: 'join' | 'increment') {
    setActionError(null);
    try {
      const updated = await updateChallenge(challengeId, action);
      setChallenges(updated);
    } catch (err) {
      setActionError(
        err instanceof ApiClientError ? err.message : 'Could not update challenge.'
      );
    }
  }

  function handleTabKeyDown(e: React.KeyboardEvent, idx: number) {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = (idx + 1) % TABS.length;
      setActiveTab(TABS[next].id);
      tabRefs.current[next]?.focus();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = (idx - 1 + TABS.length) % TABS.length;
      setActiveTab(TABS[prev].id);
      tabRefs.current[prev]?.focus();
    }
  }

  const notifications = buildSmartNotifications(aqi, routine, challenges);

  return (
    <div className="min-h-screen flex flex-col bg-[#f5fbf8]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-xl focus:bg-emerald-800 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-emerald-100 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <BreatheWiseLogo href="/" />

          <div className="flex items-center gap-2">
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
            >
              <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">
                {profile ? `${profile.city} Profile` : 'Set Household Profile'}
              </span>
              <span className="sm:hidden">Profile</span>
            </Link>

            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              aria-label={`Open alerts and reminders (${notifications.length})`}
              className="relative inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Bell className="h-4 w-4 text-teal-700" aria-hidden="true" />
              <span className="hidden sm:inline">Alerts</span>
              {notifications.length > 0 && (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-teal-700 px-1 text-[10px] font-bold text-white">
                  {notifications.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="border-t border-emerald-100/80 bg-[#f9fdfb]">
          <div
            role="tablist"
            aria-label="BreatheWise sections"
            className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 py-2 sm:px-6"
          >
            {TABS.map((tab, idx) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  id={`tab-${tab.id}`}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  aria-controls={`panel-${tab.id}`}
                  tabIndex={active ? 0 : -1}
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-emerald-100/60'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8"
      >
        {!profile && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-xs text-teal-950">
            <span>
              <strong>Personalize BreatheWise:</strong> Tell us about your household (kids/elderly,
              commute, cooking fuel, budget) for tailored AI guidance.
            </span>
            <Link
              href="/onboarding"
              className="rounded-xl bg-teal-700 px-3.5 py-1.5 font-semibold text-white hover:bg-teal-800"
            >
              Complete Onboarding
            </Link>
          </div>
        )}

        {actionError && (
          <div
            role="alert"
            className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900"
          >
            <span>{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <div
          id={`panel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`tab-${activeTab}`}
        >
          {activeTab === 'aqi' && (
            <AqiDashboard
              aqi={aqi}
              loading={aqiLoading}
              error={aqiError}
              scale={scale}
              onScaleChange={handleScaleChange}
              onSelectLocation={handleSelectLocation}
              onRetry={() => loadAqi(location.lat, location.lon, location.label, scale)}
              onLoadDemo={handleLoadDemo}
            />
          )}

          {activeTab === 'ai' && <AiAssistantPanel profile={profile} aqi={aqi} />}

          {activeTab === 'routine' && (
            <DailyRoutinePanel
              profile={profile}
              aqi={aqi}
              routine={routine}
              onRoutineChange={setRoutine}
            />
          )}

          {activeTab === 'indoor' && <IndoorHacksPanel />}

          {activeTab === 'swaps' && (
            <SustainableSwapsPanel
              profile={profile}
              onLogPreset={handleLogPreset}
              loggingPresetId={loggingPresetId}
            />
          )}

          {activeTab === 'impact' && (
            <ImpactCommunityPanel
              actions={impactActions}
              summary={impactSummary}
              challenges={challenges}
              onLogPreset={handleLogPreset}
              loggingPresetId={loggingPresetId}
              onChallengeAction={handleChallengeAction}
            />
          )}
        </div>
      </main>

      <NotificationsDrawer
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        notifications={notifications}
      />
    </div>
  );
}
