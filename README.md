<<<<<<< HEAD
# BreatheWise – AI-Powered Air Quality & Sustainable Living Assistant

**Breathe Better. Live Smarter. Build Cleaner Communities.**

BreatheWise is an India-first (and globally compatible) GenAI web application that helps families and residential communities navigate severe winter smog and urban air pollution through real-time air quality intelligence, Gemini-powered daily routines, practical indoor air solutions, and measurable low-emission habits.

---

## Core Questions BreatheWise Answers

1. **How does the current air quality affect my daily activities?**
   Real-time pollutant readings (`PM2.5`, `PM10`, `NO2`, `SO2`, `CO`, `O3`) translated into **India CPCB NAQI (0–500)** and **US EPA AQI (0–500)** categories, outdoor suitability, and sensitive-group guidance for children and elderly family members.
2. **What practical actions can my family take to reduce exposure?**
   Window-ventilation timing, kitchen exhaust habits, damp mopping, smoke-free indoor practices, HEPA sizing, and budget-aware alternatives.
3. **How can our everyday choices contribute to cleaner air?**
   Commute-personalized sustainable swaps, transparent CO₂ and trip-avoidance tracking, and privacy-conscious neighborhood challenges.

---

## Key Features

- **Professional Landing Page (`/`)**: Overview of the platform, 3-step workflow, and community impact callout.
- **Personalized Household Onboarding (`/onboarding`)**: 3-step privacy-first profiler (city/locality search, household size, children/elderly sensitivity, commute mode, outdoor duration, cooking fuel, ventilation, air purifier ownership, monthly budget, and lifestyle preferences). Optional questions can be skipped.
- **Air Quality Intelligence Dashboard (`/app`)**:
  - Live location search (India & international) via Open-Meteo Geocoding API.
  - Toggleable **India CPCB NAQI** and **US EPA AQI** standards with non-color severity badges (`LEVEL 1`–`LEVEL 6`) for accessibility.
  - 24-hour and 7-day interactive SVG trend charts with an accessible data table toggle.
  - Honest unavailable state when live sensors/APIs cannot be reached, plus a clearly labeled **Sample Demo Data (Winter Smog)** mode.
- **BreatheWise AI Assistant**:
  - Powered by Google Gemini (`gemini-3.8-flash` with automatic fallback to `gemini-3.7-flash`, `gemini-3.5-flash`, and `gemini-flash-latest`).
  - Returns structured 5-part guidance: Situation Assessment, Recommended Actions, Practical Implementation Steps, Estimated Impact, and Reasoning, plus a medical disclaimer.
- **Smart Daily Routine Generator**:
  - Generates an 8-slot personalized daily plan (Morning, Exercise, Commute, Errands, Cleaning, Cooking, Evening, Nighttime) with completion checkboxes and alternative recommendations.
- **Indoor Air Quality Hacks**:
  - Filterable by category (`Ventilation`, `Cooking`, `Dust & Smoke`, `Filtration`, `Maintenance`) and cost (`Free` filter), showing what to do, why it matters, cost, difficulty, benefits, and honest limitations (including why houseplants alone cannot remove PM2.5).
- **Sustainable Alternatives & Environmental Impact Tracker**:
  - Commute-prioritized swaps with documented emission factors, 1-click action logging, category breakdown chart, and a clear disclaimer separating estimated CO₂ savings from city-wide AQI changes.
- **Community Challenges & Smart Alerts**:
  - Join weekly clean-air challenges, log progress, copy shareable summaries, and view anonymized community participation without exposing household locations.

---

## Zero-Budget Architecture & Tech Stack

| Layer | Technology | Cost / Notes |
| --- | --- | --- |
| **Framework** | Next.js 16 (App Router), React 19, TypeScript | Open source |
| **Styling & Icons** | Tailwind CSS v4, `lucide-react` | Open source |
| **Air Quality & Geocoding** | Open-Meteo Air Quality & Geocoding APIs | **Free, no API key required** |
| **AI Engine** | Google Gemini API (server-side REST) | **Free tier** via Google AI Studio (`GEMINI_API_KEY`) |
| **Persistence** | HTTP-only `bw_session` cookie + JSON store (`.data/breathewise-store.json` with `/tmp` & memory fallback) | **Zero external DB cost**, serverless-safe |
| **Testing & Linting** | Vitest, ESLint | Open source |

---

## Project Structure

```text
src/
├── app/
│   ├── page.tsx                  # Landing page
│   ├── onboarding/page.tsx       # 3-step household onboarding
│   ├── app/page.tsx              # Main BreatheWise workspace
│   └── api/
│       ├── aqi/route.ts          # Open-Meteo AQI + CPCB NAQI calculation + cache
│       ├── geocode/route.ts      # Open-Meteo city search + cache
│       ├── profile/route.ts      # Session-scoped household profile CRUD
│       ├── ai/chat/route.ts      # Rate-limited Gemini Q&A endpoint
│       ├── ai/routine/route.ts   # Rate-limited Gemini 8-slot routine endpoint
│       ├── impact/route.ts       # Environmental impact action logger
│       └── challenges/route.ts   # Privacy-preserving community challenges
├── components/                   # Modular UI panels & accessible charts
├── lib/
│   ├── aqi.ts                    # CPCB NAQI breakpoints, US EPA categories, demo snapshot
│   ├── impact.ts                 # Documented emission factors & impact summary
│   ├── data/                     # Indoor air hacks & sustainable alternatives datasets
│   └── server/                   # Gemini client, TTL cache, rate limiter, session store
└── types/breathewise.ts          # Shared TypeScript interfaces
```

---

## Local Setup

### Prerequisites
- Node.js 20+ (tested on Node.js 22)
- A free Google AI Studio API key from [aistudio.google.com/apikey](https://aistudio.google.com/apikey)

### Installation

1. **Clone and install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and add your Gemini API key (no quotes needed):
   ```env
   GEMINI_API_KEY=your_google_ai_studio_key
   ```
   > **Note:** Never prefix this variable with `NEXT_PUBLIC_`. `GEMINI_API_KEY` is read strictly on the server.

3. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Build production bundle |
| `npm start` | Start production server |
| `npm test` | Run Vitest unit tests (`src/lib/__tests__/breathewise.test.ts`) |
| `npm run lint` | Run ESLint checks |

---

## Security, Privacy & Accessibility

- **API Key Protection:** `GEMINI_API_KEY` is used only in server-side route handlers and never sent to the browser.
- **Session Isolation:** Each browser receives an HTTP-only `bw_session` cookie so one household's profile is never exposed to another user.
- **Rate Limiting & Caching:** AI endpoints enforce per-session sliding-window rate limits and 15-minute prompt caching; AQI responses are cached for 10 minutes.
- **WCAG 2.2 AA Focus:** Semantic landmarks, visible focus rings, keyboard-navigable controls, non-color AQI severity badges, and an accessible data table alternative for charts.

---

## Deployment

### Vercel (Free Tier)
1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Import the project into [Vercel](https://vercel.com).
3. Add `GEMINI_API_KEY` in **Project Settings → Environment Variables**.
4. Deploy.

### Self-Hosted Node.js
```bash
npm run build
GEMINI_API_KEY=your_key npm start
```

---

## Disclaimer

BreatheWise provides informational environmental and household guidance only. It does not provide medical diagnoses or guarantee protection against air pollution. Always consult a qualified healthcare professional for severe or persistent respiratory symptoms.
=======
# air-quality-managment-dashborad-for-promptwars
This is a resposiotory to hold the air quality managment dashborad for promptwars hackathon
>>>>>>> d7cba674823434feedf005fed1bc6e135d23f8e9
