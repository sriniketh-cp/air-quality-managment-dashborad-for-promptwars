import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  CalendarCheck2,
  CheckCircle2,
  Home,
  Leaf,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { BreatheWiseLogo } from '@/components/BreatheWiseLogo';

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-[#effaf4] via-white to-[#f2fafc]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-xl focus:bg-emerald-800 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>
      {/* Navigation */}
      <header className="sticky top-0 z-30 border-b border-emerald-100/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <BreatheWiseLogo />
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-700">
            <a href="#features" className="hover:text-teal-700 transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-teal-700 transition-colors">
              How It Works
            </a>
            <a href="#community-impact" className="hover:text-teal-700 transition-colors">
              Community Impact
            </a>
          </nav>
          <div className="flex items-center gap-2.5">
            <Link
              href="/onboarding"
              className="hidden sm:inline-flex items-center rounded-xl border border-emerald-200 bg-white px-3.5 py-2 text-sm font-semibold text-emerald-900 hover:bg-emerald-50 transition-colors"
            >
              Personalize Profile
            </Link>
            <Link
              href="/app"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 transition-colors"
            >
              Explore Your Air Quality
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-4 pt-12 pb-16 sm:px-6 sm:pt-18 sm:pb-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-semibold text-teal-900">
                <Sparkles className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                India-First &amp; Global Air Quality Intelligence
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.12]">
                Breathe Better. Live Smarter.{' '}
                <span className="bg-gradient-to-r from-emerald-700 via-teal-600 to-sky-600 bg-clip-text text-transparent">
                  Build Cleaner Communities.
                </span>
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-slate-700 sm:text-lg">
                BreatheWise helps families navigate severe winter smog and urban air pollution with
                real-time AQI insights, Gemini-powered daily routines, practical indoor air hacks,
                and measurable low-emission habits tailored to your home and budget.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/app"
                  className="inline-flex items-center gap-2 rounded-2xl bg-emerald-700 px-6 py-3.5 text-base font-semibold text-white shadow-md shadow-emerald-900/10 hover:bg-emerald-800 transition-all"
                >
                  Explore Your Air Quality
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </Link>
                <Link
                  href="/onboarding"
                  className="inline-flex items-center gap-2 rounded-2xl border border-teal-200 bg-white px-5 py-3.5 text-base font-semibold text-teal-900 hover:bg-teal-50 transition-all"
                >
                  Set Up Household Profile
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-3 text-xs text-slate-700">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  <span>India CPCB NAQI &amp; US EPA scales</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  <span>Budget-aware indoor &amp; commute tips</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  <span>Privacy-first, zero personal PII</span>
                </div>
              </div>
            </div>

            {/* Hero Visual Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-emerald-100 bg-white p-6 shadow-xl shadow-emerald-950/5 space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                      Three Questions Answered Daily
                    </p>
                    <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                      Actionable Guidance for Your Home
                    </h2>
                  </div>
                  <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                    <Activity className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>

                <ul className="space-y-3.5 text-sm text-slate-700">
                  <li className="rounded-2xl bg-[#f4fbf7] p-3.5 border border-emerald-100">
                    <p className="font-semibold text-slate-900">
                      1. How does today&apos;s air affect my routine?
                    </p>
                    <p className="text-xs text-slate-600 mt-1">
                      Live PM2.5, PM10, NO2, and O3 readings translated into clear outdoor safety
                      guidance for kids, elderly, and commuters.
                    </p>
                  </li>
                  <li className="rounded-2xl bg-[#f2fafc] p-3.5 border border-sky-100">
                    <p className="font-semibold text-slate-900">
                      2. How can my family reduce exposure indoors?
                    </p>
                    <p className="text-xs text-slate-600 mt-1">
                      Window-timing strategies, kitchen exhaust habits, damp mopping, and honest HEPA
                      or zero-cost alternatives.
                    </p>
                  </li>
                  <li className="rounded-2xl bg-teal-50/60 p-3.5 border border-teal-100">
                    <p className="font-semibold text-slate-900">
                      3. How do our choices support cleaner air?
                    </p>
                    <p className="text-xs text-slate-600 mt-1">
                      Track estimated CO2 avoided from transit swaps, combined errands, and
                      neighborhood clean-air challenges.
                    </p>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Highlights */}
        <section id="features" className="border-t border-emerald-100 bg-white py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                Platform Capabilities
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Built for Real Families, Not Generic Advice
              </h2>
              <p className="mt-2 text-slate-600">
                Every module adapts to your city, household members, cooking setup, commute, and
                monthly budget.
              </p>
            </div>

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  icon: Activity,
                  title: 'Air Quality Intelligence',
                  desc: 'Real-time Open-Meteo pollutant readings with India CPCB NAQI and US EPA scales, 24h/7d trends, and honest unavailable states.',
                },
                {
                  icon: BrainCircuit,
                  title: 'BreatheWise AI (Gemini)',
                  desc: 'Ask natural-language questions and get structured 5-part answers with practical steps, reasoning, and safety disclaimers.',
                },
                {
                  icon: CalendarCheck2,
                  title: 'Smart Daily Routine Planner',
                  desc: 'AI-generated 8-slot daily plans covering morning windows, exercise, school/office commute, cooking, and sleep air.',
                },
                {
                  icon: Home,
                  title: 'Indoor Air Quality Hacks',
                  desc: 'Evidence-based solutions ranked by cost and difficulty—plus clear limitations on air purifiers and houseplants.',
                },
                {
                  icon: Leaf,
                  title: 'Sustainable Swaps & Impact',
                  desc: 'Personalized transit, errand-batching, and energy swaps with transparent emission factors and CO2 avoided tracking.',
                },
                {
                  icon: Users,
                  title: 'Community Challenges',
                  desc: 'Join privacy-conscious neighborhood goals like Smoke-Free Household Week and 7-Day Low-Emission Commuting.',
                },
              ].map((feat) => (
                <div
                  key={feat.title}
                  className="rounded-2xl border border-emerald-100 bg-[#f9fdfb] p-6 shadow-xs hover:shadow-md transition-shadow"
                >
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                    <feat.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-slate-900">{feat.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{feat.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="py-16 bg-[#f3fbf7] border-t border-emerald-100">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="text-center max-w-2xl mx-auto">
              <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                Simple 3-Step Workflow
              </p>
              <h2 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
                How BreatheWise Works
              </h2>
            </div>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {[
                {
                  step: '01',
                  title: 'Share Your Household Context',
                  desc: 'Pick your city or locality, household sensitivity (kids/elderly), commute, cooking fuel, and budget. Skip anything optional.',
                },
                {
                  step: '02',
                  title: 'Understand Local Air Quality',
                  desc: 'See live PM2.5, PM10, NO2, SO2, CO, and O3 concentrations alongside clear outdoor activity suitability.',
                },
                {
                  step: '03',
                  title: 'Follow & Track Your Plan',
                  desc: 'Use your AI-generated daily routine, apply indoor air hacks, and log low-emission actions with your community.',
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs"
                >
                  <span className="text-xs font-extrabold tracking-widest text-teal-700">
                    STEP {item.step}
                  </span>
                  <h3 className="mt-2 text-lg font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Community Impact */}
        <section id="community-impact" className="border-t border-emerald-100 bg-white py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="rounded-3xl bg-gradient-to-br from-emerald-800 via-teal-800 to-sky-900 p-8 sm:p-12 text-white shadow-lg">
              <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
                <div className="lg:col-span-8 space-y-4">
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    Transparent &amp; Privacy-Conscious Impact
                  </div>
                  <h2 className="text-2xl font-bold sm:text-3xl">
                    Collective Neighborhood Habits Matter
                  </h2>
                  <p className="text-sm sm:text-base text-emerald-50/90 leading-relaxed max-w-2xl">
                    While no single household can change city-wide AQI overnight, switching short
                    vehicle trips to public transit, stopping open leaf burning, and cutting
                    standby energy use meaningfully lowers local emissions when communities act
                    together.
                  </p>
                </div>
                <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
                  <Link
                    href="/app"
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3.5 text-sm font-bold text-emerald-900 hover:bg-emerald-50 transition-colors"
                  >
                    Launch BreatheWise App
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/onboarding"
                    className="inline-flex items-center justify-center rounded-2xl border border-white/30 bg-white/10 px-5 py-3.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
                  >
                    Start Onboarding
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-emerald-100 bg-white py-8 text-xs text-slate-600">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            <strong>BreatheWise</strong> — Environmental technology for cleaner homes and
            communities. Informational guidance only; consult a healthcare professional for medical
            concerns.
          </p>
          <p>Air Quality Data: Open-Meteo API • AI: Google Gemini</p>
        </div>
      </footer>
    </div>
  );
}
