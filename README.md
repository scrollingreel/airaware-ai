# AirAware AI — Urban Air Quality Assistant

**Challenge:** Hack2Skill Main Challenge 06 — Urban Air Quality Assistant  
**Live Deployment:** https://scrollingreel.github.io/airaware-ai/  
**Source Repository:** https://github.com/scrollingreel/airaware-ai  

---

## Overview

**AirAware AI** is a context-aware urban air quality intelligence and exposure-guidance web application. Rather than displaying raw numbers without context, it combines live atmospheric telemetry, 48-hour pollutant forecasts, meteorological dispersion context, voluntary sensitivity profiles, and activity intensity to answer practical everyday questions: *Can I run today? When is the cleanest time to go outside? Should I keep windows open? Which mask actually helps?*

---

## Problem & Solution

### Problem
Urban residents often see a single AQI number without knowing **which pollutant** drives the risk, **which index scale** (US EPA vs. European EEA) is shown, **when** conditions will improve over the next 24 hours, or **how** their activity and respiratory sensitivity alter exposure risk.

### Solution
AirAware AI integrates live Open-Meteo atmospheric data with structured, explainable decision engines:
1. **Live Air Quality Dashboard** — City search (geocoding autocomplete), optional permission-based browser geolocation, live US AQI & European AQI (kept strictly separate), six core pollutants (`PM2.5`, `PM10`, `O3`, `NO2`, `SO2`, `CO`) in `μg/m³`, observation timestamp, data freshness indicator, and dispersion weather (temperature, humidity, wind speed & direction).
2. **48-Hour Forecast & Visual Analytics** — Interactive Recharts charts separating **recent 6h modeled trend** from **next 24h/48h forecast**, plus automated detection of **best daytime outdoor windows** and **peak pollution periods**.
3. **Personalized Action Engine** — Prioritized (`high` / `medium` / `low`) action cards covering outdoor vs. indoor activity, timing windows, window ventilation, particle-vs-ozone mask selection, commute routes, and vulnerable group protection, each with reasoning, exact data context, confidence, and uncertainty notes.
4. **Interactive Activity Planner** — Evaluates **Walking, Running, Cycling, Outdoor Sports, Commuting, Outdoor Work, and Children Playing Outdoors** with adjustable duration and voluntary sensitivity profiles.
5. **Context-Aware AI Assistant** — Grounded conversational assistant answering practical air-quality questions with live telemetry, forecast trajectory, prompt-injection guards, and off-topic filtering.
6. **Pollutant Guide & Scale Explainer** — Plain-English explanations of `PM2.5`, `PM10`, `O3`, `NO2`, `SO2`, and `CO` benchmarked against WHO 2021 air quality guidelines.

---

## Architecture & Technology Stack

- **Framework:** Next.js 16 (App Router, static export via `output: "export"`)
- **Language:** TypeScript (`strict` mode)
- **UI & Styling:** React 19, Tailwind CSS v4 (Light & Dark modes), Lucide Icons
- **Visualizations:** Recharts (`AreaChart`, `LineChart`, `ResponsiveContainer`)
- **Testing:** Vitest unit tests (`src/lib/__tests__/airAware.test.ts`), ESLint, TypeScript compiler
- **Deployment:** GitHub Pages via GitHub Actions (`.github/workflows/deploy.yml`)

```text
src/
├── app/                   # Next.js App Router layout, styles, root page
├── components/            # Modular UI (Header, Overview, Forecast, Planner, Assistant, Guide)
├── lib/
│   ├── airQualityApi.ts   # Open-Meteo AQ, Weather, Geocoding, BigDataCloud + simulated fallback
│   ├── aqi.ts             # US EPA & European EEA categorization, dominant pollutant, freshness
│   ├── forecastAnalyzer.ts# 48h trend direction, best outdoor windows, peak risk detection
│   ├── actionEngine.ts    # Personalized Action Engine & Activity Exposure Evaluator
│   ├── assistantEngine.ts # Deterministic contextual assistant + safety/injection guards
│   └── pollutants.ts      # WHO 2021 benchmarks & plain-English pollutant reference
└── types/airQuality.ts    # Shared strict TypeScript domain models
```

---

## Data Providers & Attribution

All environmental telemetry is retrieved live with zero mandatory API keys:
- **Open-Meteo Air Quality API** (`air-quality-api.open-meteo.com`, Copernicus CAMS atmospheric modeling, CC BY 4.0) — US AQI, European AQI, hourly sub-indices, `PM2.5`, `PM10`, `O3`, `NO2`, `SO2`, `CO`, dust, and UV index.
- **Open-Meteo Weather Forecast API** (`api.open-meteo.com`, CC BY 4.0) — Ambient temperature, relative humidity, wind speed, and wind direction.
- **Open-Meteo Geocoding API** (`geocoding-api.open-meteo.com`) — City search autocomplete and timezone resolution.
- **BigDataCloud Reverse Geocoding** (`api.bigdatacloud.net`) — Optional client-side city resolution only after the user grants browser geolocation permission.

If live API retrieval fails (for example, offline or network outage), AirAware AI surfaces an explicit alert banner with a retry button and clearly labels fallback values as **Simulated Fallback Dataset (Not Live Atmospheric Telemetry)**.

---

## AI Functionality & Decision Logic

- **AI Implementation:** **Contextual Rule-Based Intelligence Engine** (`src/lib/assistantEngine.ts` + `src/lib/actionEngine.ts`). No external LLM API key is configured or shipped in this public static deployment, and AirAware AI transparently surfaces this in the Assistant header.
- **How Decisions Work:**
  - Intent and entity extraction detects both the user's question focus (running, commuting, windows/ventilation, masks, forecasts, pollutants, vulnerable groups) and specific activity keywords.
  - Responses and action cards are dynamically grounded in the active city's live US AQI, European AQI, dominant pollutant sub-index, WHO benchmark ratio, dispersion wind speed, 24–48h forecast windows, and locally selected sensitivity profile.
  - **Safety Guardrails:** Input length limits (500 chars), control-character sanitization, prompt-injection and off-topic filtering, explicit forecast uncertainty notes, and non-diagnostic disclaimers.

---

## Local Setup

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### Environment Variables
No environment variables or API keys are required for local development. For subpath static deployment (e.g., GitHub Pages), `NEXT_PUBLIC_BASE_PATH=/airaware-ai` is set during `npm run build`.

---

## Testing & Verification

```bash
npm test            # Runs Vitest unit tests across AQI scales, forecast windows, action engine, and assistant guards
npx tsc --noEmit    # Strict TypeScript type-checking
npm run lint        # ESLint verification
npm run build       # Production static export build into out/
```

---

## Privacy, Safety & Limitations

- **Privacy:** No user accounts, no backend database, no analytics tracking. Browser geolocation runs only on explicit user click; theme and sensitivity preferences stay in `localStorage`.
- **Safety Limitations:** AirAware AI provides informational exposure guidance, **not** medical diagnoses or clinical advice.
- **Model Resolution:** Open-Meteo CAMS data uses regional atmospheric modeling (~10–40 km resolution). Street-level pollution directly beside traffic bottlenecks, construction dust, or localized burning can be higher than city-grid averages.

---

## Future Improvements

- Optional server-side LLM enhancement (e.g., Gemini API via edge route) for multi-turn natural follow-up synthesis when server credentials are configured.
- Multi-city side-by-side commute route comparison and localized sensor-network overlays where open station feeds exist.
