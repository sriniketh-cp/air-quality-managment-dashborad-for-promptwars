'use client';

import { useEffect, useRef } from 'react';
import { AlertTriangle, Bell, Info, X } from 'lucide-react';
import type {
  AqiSnapshot,
  CommunityChallenge,
  DailyRoutinePlan,
  SmartNotification,
} from '@/types/breathewise';

export function buildSmartNotifications(
  aqi: AqiSnapshot | null,
  routine: DailyRoutinePlan | null,
  challenges: CommunityChallenge[]
): SmartNotification[] {
  const list: SmartNotification[] = [];

  if (aqi && aqi.indexValue !== null) {
    const isHigh =
      (aqi.scaleUsed === 'IN_NAQI' && aqi.indexValue > 200) ||
      (aqi.scaleUsed === 'US_EPA' && aqi.indexValue > 150);

    if (isHigh) {
      list.push({
        id: 'aqi-alert',
        severity: aqi.indexValue > 300 ? 'critical' : 'warning',
        title: `${aqi.category.label} Air Quality (${aqi.indexValue})`,
        message: aqi.outdoorSuitability.summary,
        timestamp: aqi.timestamp,
        basis: aqi.isDemo ? 'Based on Sample Demo Data' : `Based on ${aqi.source}`,
      });
    } else {
      list.push({
        id: 'aqi-window',
        severity: 'info',
        title: `Outdoor Window: ${aqi.outdoorSuitability.status}`,
        message: aqi.outdoorSuitability.summary,
        timestamp: aqi.timestamp,
        basis: aqi.isDemo ? 'Based on Sample Demo Data' : `Based on ${aqi.source}`,
      });
    }
  }

  if (routine) {
    const remaining = routine.items.filter((i) => !i.completed).length;
    if (remaining > 0) {
      list.push({
        id: 'routine-pending',
        severity: 'info',
        title: `${remaining} Daily Routine Step${remaining > 1 ? 's' : ''} Remaining`,
        message: 'Check off completed clean-air habits in your Smart Daily Routine tab.',
        timestamp: routine.generatedAt,
        basis: 'Based on your current session routine',
      });
    }
  }

  const activeChallenge = challenges.find(
    (c) => c.userJoined && c.userProgress < c.targetActions
  );
  if (activeChallenge) {
    list.push({
      id: `challenge-${activeChallenge.id}`,
      severity: 'info',
      title: `Challenge in Progress: ${activeChallenge.title}`,
      message: `${activeChallenge.userProgress} of ${activeChallenge.targetActions} actions logged.`,
      timestamp: new Date().toISOString(),
      basis: 'Based on your joined community challenge',
    });
  }

  return list;
}

export function NotificationsDrawer({
  open,
  onClose,
  notifications,
}: {
  open: boolean;
  onClose: () => void;
  notifications: SmartNotification[];
}) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="notifications-dialog-title"
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/30 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="h-full w-full max-w-md bg-white shadow-2xl border-l border-emerald-100 flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-teal-700" aria-hidden="true" />
            <h2 id="notifications-dialog-title" className="text-base font-bold text-slate-900">
              Smart Alerts &amp; Reminders
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700 border border-slate-200">
            Alerts are generated from your currently loaded air-quality observation and session
            goals (no silent background tracking).
          </p>

          {notifications.length === 0 ? (
            <p className="text-sm text-slate-600 py-8 text-center">
              No active alerts right now.
            </p>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-xl border p-4 text-xs space-y-1.5 ${
                  n.severity === 'critical'
                    ? 'border-red-300 bg-red-50 text-red-950'
                    : n.severity === 'warning'
                      ? 'border-amber-300 bg-amber-50 text-amber-950'
                      : 'border-emerald-200 bg-[#f4fbf7] text-slate-800'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-sm">
                  {n.severity === 'info' ? (
                    <Info className="h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>{n.title}</span>
                </div>
                <p className="leading-relaxed">{n.message}</p>
                <p className="text-[11px] opacity-85">
                  {n.basis} • {new Date(n.timestamp).toLocaleString()}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
