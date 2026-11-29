// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AiAssistantPanel } from '@/components/AiAssistantPanel';
import { AqiDashboard } from '@/components/AqiDashboard';
import { ImpactCommunityPanel } from '@/components/ImpactCommunityPanel';
import { IndoorHacksPanel } from '@/components/IndoorHacksPanel';
import { NotificationsDrawer } from '@/components/NotificationsDrawer';
import { createDemoAqiSnapshot } from '@/lib/aqi';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('BreatheWise UI Components & Accessibility', () => {
  it('renders honest unavailable state and triggers demo data callback in AqiDashboard', () => {
    const onRetry = vi.fn();
    const onLoadDemo = vi.fn();

    render(
      <AqiDashboard
        aqi={null}
        loading={false}
        error="Open-Meteo unreachable"
        scale="IN_NAQI"
        onScaleChange={vi.fn()}
        onSelectLocation={vi.fn()}
        onRetry={onRetry}
        onLoadDemo={onLoadDemo}
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent(/Live Air Quality Data Unavailable/i);
    fireEvent.click(screen.getByRole('button', { name: /Load Sample Demo Data/i }));
    expect(onLoadDemo).toHaveBeenCalledTimes(1);
  });

  it('renders AQI demo data, non-color severity badge, and accessible trend table', () => {
    const demo = createDemoAqiSnapshot('IN_NAQI');
    demo.pollutants.so2 = null; // verify missing pollutant renders as Unavailable

    render(
      <AqiDashboard
        aqi={demo}
        loading={false}
        error={null}
        scale="IN_NAQI"
        onScaleChange={vi.fn()}
        onSelectLocation={vi.fn()}
        onRetry={vi.fn()}
        onLoadDemo={vi.fn()}
      />
    );

    expect(screen.getByText(/SAMPLE DEMO DATA ACTIVE/i)).toBeInTheDocument();
    expect(screen.getByText(/LEVEL \d/i)).toBeInTheDocument();
    expect(screen.getByText('Unavailable')).toBeInTheDocument();

    const tableBtn = screen.getByRole('button', { name: /Accessible Table/i });
    fireEvent.click(tableBtn);
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('submits a prompt in AiAssistantPanel and renders 5-part structured guidance', async () => {
    global.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          answer: {
            situationAssessment: 'PM2.5 is high today.',
            recommendedActions: ['Switch to indoor stretching'],
            implementationSteps: ['Close balcony doors'],
            estimatedImpact: 'Lowers inhaled PM2.5.',
            reasoning: 'High outdoor particulate concentration.',
            medicalDisclaimer: 'Consult a doctor for severe symptoms.',
            modelUsed: 'gemini-3.8-flash',
            cached: false,
          },
        }),
        { status: 200 }
      )
    );

    render(<AiAssistantPanel profile={null} aqi={null} />);
    const promptBtn = screen.getByRole('button', {
      name: /Is it safe to go jogging outside today\?/i,
    });
    fireEvent.click(promptBtn);

    await waitFor(() => {
      expect(screen.getByText(/1\. Situation Assessment/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/Switch to indoor stretching/i)).toBeInTheDocument();
    expect(screen.getByText(/Consult a doctor for severe symptoms\./i)).toBeInTheDocument();
  });

  it('filters IndoorHacksPanel by free-only and displays houseplant limitation', () => {
    render(<IndoorHacksPanel />);
    expect(screen.getByText(/cannot meaningfully remove harmful PM2\.5/i)).toBeInTheDocument();

    const freeCheckbox = screen.getByRole('checkbox', { name: /Zero-cost \/ Free only/i });
    fireEvent.click(freeCheckbox);
    expect(
      screen.queryByText(/Use a True HEPA \(H13\/H14\) Purifier/i)
    ).not.toBeInTheDocument();
    expect(screen.getByText(/Switch from Dry Brooming to Damp Mopping/i)).toBeInTheDocument();
  });

  it('renders ImpactCommunityPanel disclaimer and triggers challenge join', () => {
    const onChallengeAction = vi.fn().mockResolvedValue(undefined);
    render(
      <ImpactCommunityPanel
        actions={[]}
        summary={{
          totalCo2AvoidedKg: 0,
          totalTripsAvoided: 0,
          totalEnergySavedKwh: 0,
          completedActionsCount: 0,
          householdEstimatedMonthlyKg: 0,
          disclaimer:
            'Estimated CO2 reductions do not directly cause a measurable change in city-wide AQI.',
        }}
        challenges={[
          {
            id: 'smoke-free-household',
            title: 'Smoke-Free Household Challenge',
            description: 'Keep indoor air clean.',
            category: 'Indoor Air',
            durationDays: 7,
            targetActions: 7,
            participantsCount: 198,
            communityCompletions: 114,
            userJoined: false,
            userProgress: 0,
          },
        ]}
        onLogPreset={vi.fn()}
        loggingPresetId={null}
        onChallengeAction={onChallengeAction}
      />
    );

    expect(
      screen.getByText(/do not directly cause a measurable change in city-wide AQI/i)
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Join Challenge/i }));
    expect(onChallengeAction).toHaveBeenCalledWith('smoke-free-household', 'join');
  });

  it('closes NotificationsDrawer on Escape key press', () => {
    const onClose = vi.fn();
    render(
      <NotificationsDrawer
        open={true}
        onClose={onClose}
        notifications={[
          {
            id: '1',
            severity: 'warning',
            title: 'Poor Air Quality',
            message: 'Limit outdoor exercise.',
            timestamp: '2026-11-29T08:00:00Z',
            basis: 'Based on Open-Meteo',
          },
        ]}
      />
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
