'use client';

import { useCallback, useEffect, useState } from 'react';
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
import { AiAssistantPanel } from '@/components/AiAssistantPanel';
import { AqiDashboard } from '@/components/AqiDashboard';
import { BreatheWiseLogo } from '@/components/BreatheWiseLogo';
import { DailyRoutinePanel } from '@/components/DailyRoutinePanel';
import { ImpactCommunityPanel } from '@/components/ImpactCommunityPanel';
import { IndoorHacksPanel } from '@/components/IndoorHacksPanel';
import {
  buildSmartNotifications,
  NotificationsDrawer,
} from '@/components/NotificationsDrawer';
import { SustainableSwapsPanel } from '@/components/SustainableSwapsPanel';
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

  const fetchAqi = useCallback(
    async (lat: number, lon: number, label: string, selectedScale: AqiScale) => {
      setAqiLoading(true);
      setAqiError(null);
      try {
        const params = new URLSearchParams({
          lat: String(lat),
          lon: String(lon),
          label,
          scale: selectedScale,
        });
        const res = await fetch(`/api/aqi?${params.toString()}`);
        const data = (await res.json()) as AqiSnapshot & { error?: string };
        if (!res.ok) {
          setAqi(null);
          setAqiError(data.error ?? 'Could not fetch live air quality data.');
        } else {
          setAqi(data);
        }
      } catch {
        setAqi(null);
        setAqiError('Network error while connecting to Open-Meteo Air Quality API.');
      } finally {
        setAqiLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    async function init() {
      let initialLat = 28.6139;
      let initialLon = 77.209;
      let initialLabel = 'New Delhi, India';
      let initialScale: AqiScale = 'IN_NAQI';

      try {
        const [profRes, routRes, impRes, chalRes] = await Promise.all([
          fetch('/api/profile'),
          fetch('/api/ai/routine'),
          fetch('/api/impact'),
          fetch('/api/challenges'),
        ]);

        if (profRes.ok) {
          const profData = (await profRes.json()) as { profile: HouseholdProfile | null };
          if (profData.profile) {
            setProfile(profData.profile);
            initialLat = profData.profile.latitude;
            initialLon = profData.profile.longitude;
            initialLabel = `${
              profData.profile.locality ? profData.profile.locality + ', ' : ''
            }${profData.profile.city}, ${profData.profile.country}`;
            initialScale = profData.profile.aqiScalePreference;
            setLocation({ lat: initialLat, lon: initialLon, label: initialLabel });
            setScale(initialScale);
          }
        }
        if (routRes.ok) {
          const routData = (await routRes.json()) as { routine: DailyRoutinePlan | null };
          if (routData.routine) setRoutine(routData.routine);
        }
        if (impRes.ok) {
          const impData = (await impRes.json()) as {
            actions: ImpactAction[];
            summary: ImpactSummary;
          };
          setImpactActions(impData.actions ?? []);
          if (impData.summary) setImpactSummary(impData.summary);
        }
        if (chalRes.ok) {
          const chalData = (await chalRes.json()) as { challenges: CommunityChallenge[] };
          setChallenges(chalData.challenges ?? []);
        }
      } catch {
        // Proceed to fetch AQI with defaults
      }

      fetchAqi(initialLat, initialLon, initialLabel, initialScale);
    }

    init();
  }, [fetchAqi]);

  function handleScaleChange(newScale: AqiScale) {
    setScale(newScale);
    if (aqi?.isDemo) {
      setAqi(createDemoAqiSnapshot(newScale, profile ?? undefined));
    } else {
      fetchAqi(location.lat, location.lon, location.label, newScale);
    }
  }

  function handleSelectLocation(lat: number, lon: number, label: string) {
    setLocation({ lat, lon, label });
    fetchAqi(lat, lon, label, scale);
  }

  function handleLoadDemo() {
    setAqiError(null);
    setAqi(createDemoAqiSnapshot(scale, profile ?? undefined));
  }

  async function handleLogPreset(presetId: string) {
    setLoggingPresetId(presetId);
    try {
      const res = await fetch('/api/impact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ presetId }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          actions: ImpactAction[];
          summary: ImpactSummary;
        };
        setImpactActions(data.actions);
        setImpactSummary(data.summary);
      }
    } finally {
      setLoggingPresetId(null);
    }
  }

  async function handleChallengeAction(challengeId: string, action: 'join' | 'increment') {
    const res = await fetch('/api/challenges', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ challengeId, action }),
    });
    if (res.ok) {
      const data = (await res.json()) as { challenges: CommunityChallenge[] };
      setChallenges(data.challenges);
    }
  }

  const notifications = buildSmartNotifications(aqi, routine, challenges);

  return (
    <div className="min-h-screen flex flex-col bg-[#f5fbf8]">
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
          <nav
            aria-label="BreatheWise sections"
            className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 py-2 sm:px-6"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={active ? 'page' : undefined}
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
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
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

        {activeTab === 'aqi' && (
          <AqiDashboard
            aqi={aqi}
            loading={aqiLoading}
            error={aqiError}
            scale={scale}
            onScaleChange={handleScaleChange}
            onSelectLocation={handleSelectLocation}
            onRetry={() => fetchAqi(location.lat, location.lon, location.label, scale)}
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
      </main>

      <NotificationsDrawer
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        notifications={notifications}
      />
    </div>
  );
}
