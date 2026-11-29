"use client";

import React from "react";
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Compass,
  Droplets,
  Info,
  MapPin,
  ShieldCheck,
  Sparkles,
  Thermometer,
  Wind,
} from "lucide-react";
import type {
  ActionRecommendation,
  ActivityId,
  AirQualitySnapshot,
  ForecastAnalysis,
  HealthProfileId,
  IndexScale,
  PollutantKey,
} from "@/types/airQuality";
import {
  formatFreshness,
  formatWindDirection,
  getAqiCategory,
  getDominantPollutant,
  getEuropeanAqiCategory,
  getUsAqiCategory,
  HEALTH_PROFILES,
} from "@/lib/aqi";
import { ACTIVITIES } from "@/lib/actionEngine";
import { POLLUTANT_GUIDES, POLLUTANT_ORDER } from "@/lib/pollutants";
import { ForecastSection } from "@/components/ForecastSection";

interface DashboardOverviewProps {
  snapshot: AirQualitySnapshot;
  forecast: ForecastAnalysis;
  recommendations: ActionRecommendation[];
  indexScale: IndexScale;
  selectedActivity: ActivityId;
  onChangeActivity: (id: ActivityId) => void;
  healthProfile: HealthProfileId;
  darkMode: boolean;
  onOpenPollutantGuide: (key: PollutantKey) => void;
  onAskAssistant: (prompt: string) => void;
}

const PRIORITY_STYLES = {
  high: "bg-red-500/12 text-red-700 border-red-500/30 dark:text-red-300 dark:border-red-500/40",
  medium:
    "bg-amber-500/12 text-amber-800 border-amber-500/30 dark:text-amber-300 dark:border-amber-500/40",
  low: "bg-emerald-500/12 text-emerald-700 border-emerald-500/30 dark:text-emerald-300 dark:border-emerald-500/40",
};

export function DashboardOverview({
  snapshot,
  forecast,
  recommendations,
  indexScale,
  selectedActivity,
  onChangeActivity,
  healthProfile,
  darkMode,
  onOpenPollutantGuide,
  onAskAssistant,
}: DashboardOverviewProps) {
  const primaryValue = indexScale === "us" ? snapshot.usAqi : snapshot.europeanAqi;
  const primaryCat = getAqiCategory(primaryValue, indexScale);
  const usCat = getUsAqiCategory(snapshot.usAqi);
  const eaqiCat = getEuropeanAqiCategory(snapshot.europeanAqi);
  const dominant = getDominantPollutant(snapshot.currentSubIndices, snapshot.current);
  const freshness = formatFreshness(snapshot.observedAt, snapshot.utcOffsetSeconds);
  const profile = HEALTH_PROFILES[healthProfile];

  return (
    <div className="space-y-6">
      {/* Hero Air Quality + Dispersion Context */}
      <section
        aria-labelledby="live-aqi-heading"
        className={`rounded-2xl border bg-white p-5 shadow-xs dark:bg-[#101827] sm:p-6 ${primaryCat.accentBorderClass}`}
      >
        <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
          {/* Left: Primary Index Dial & Category */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center lg:col-span-7">
            <div
              className={`flex h-32 w-32 shrink-0 flex-col items-center justify-center rounded-2xl ring-4 ${primaryCat.badgeBgClass} ${primaryCat.ringClass}`}
            >
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                {indexScale === "us" ? "US AQI" : "EU AQI"}
              </span>
              <span
                className="mt-0.5 font-mono text-4xl font-extrabold tracking-tight"
                style={{ color: primaryCat.colorHex }}
              >
                {primaryValue !== null ? Math.round(primaryValue) : "—"}
              </span>
              <span className="mt-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                {indexScale === "us" ? "EPA 0–500" : "EEA 0–100+"}
              </span>
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1
                  id="live-aqi-heading"
                  className="flex items-center gap-1.5 text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl"
                >
                  <MapPin className="h-5 w-5 shrink-0 text-sky-600 dark:text-sky-400" />
                  <span>{snapshot.location.name}</span>
                </h1>
                <span className="text-sm text-slate-500 dark:text-slate-400">
                  {[snapshot.location.admin1, snapshot.location.country].filter(Boolean).join(", ")}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ${primaryCat.badgeBgClass} ${primaryCat.badgeTextClass}`}
                >
                  {primaryCat.label}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  Lead pollutant: <strong>{dominant.label}</strong>
                </span>
              </div>

              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                {primaryCat.healthGuidance}
              </p>

              {/* Metadata & Scale Transparency */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    Observed{" "}
                    <span className="font-mono">{snapshot.observedAt.replace("T", " ")}</span>{" "}
                    ({snapshot.timezoneAbbreviation})
                  </span>
                </span>
                <span
                  className={`whitespace-nowrap font-semibold ${
                    freshness.isStale ? "text-amber-600 dark:text-amber-400" : ""
                  }`}
                >
                  {freshness.label}
                </span>
                <span className="whitespace-nowrap">Source: {snapshot.providerName}</span>
              </div>
            </div>
          </div>

          {/* Right: Dual Index Clarity & Weather Dispersion */}
          <div className="grid gap-3 sm:grid-cols-2 lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
                <span>Index Systems (Separate)</span>
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <div className="mt-2 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-300">US AQI (EPA 0–500):</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {snapshot.usAqi ?? "N/A"}{" "}
                    <span className="font-sans font-normal text-slate-500">({usCat.shortLabel})</span>
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-300">EU AQI (EEA 0–100+):</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {snapshot.europeanAqi ?? "N/A"}{" "}
                    <span className="font-sans font-normal text-slate-500">
                      ({eaqiCat.shortLabel})
                    </span>
                  </span>
                </div>
              </div>
              <p className="mt-2 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                Scales differ in averaging windows &amp; breakpoints and are never merged.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Dispersion Weather
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center gap-1.5">
                  <Thermometer className="h-3.5 w-3.5 text-orange-500" />
                  <span className="font-mono font-semibold text-slate-900 dark:text-white">
                    {snapshot.weather.temperatureC !== null
                      ? `${Math.round(snapshot.weather.temperatureC)}°C`
                      : "N/A"}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Droplets className="h-3.5 w-3.5 text-sky-500" />
                  <span className="font-mono font-semibold text-slate-900 dark:text-white">
                    {snapshot.weather.humidityPct !== null
                      ? `${Math.round(snapshot.weather.humidityPct)}% RH`
                      : "N/A"}
                  </span>
                </div>
                <div className="col-span-2 flex items-center gap-1.5">
                  <Wind className="h-3.5 w-3.5 text-emerald-500" />
                  <span className="font-mono font-semibold text-slate-900 dark:text-white">
                    {snapshot.weather.windSpeedKmh !== null
                      ? `${Math.round(snapshot.weather.windSpeedKmh)} km/h`
                      : "N/A"}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-slate-500 dark:text-slate-400">
                    <Compass className="h-3 w-3" />
                    {formatWindDirection(snapshot.weather.windDirectionDeg)}
                  </span>
                </div>
              </div>
              <p className="mt-2 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                {snapshot.weather.windSpeedKmh !== null && snapshot.weather.windSpeedKmh < 7
                  ? "Light wind slows pollutant dispersion."
                  : "Active breeze aids local pollutant dispersion."}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Personalized Action Engine */}
      <section
        aria-labelledby="actions-heading"
        className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#101827] sm:p-6"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
              <h2
                id="actions-heading"
                className="text-lg font-bold tracking-tight text-slate-900 dark:text-white"
              >
                Personalized Action Engine
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              Tailored for <strong>{profile.label}</strong> &amp;{" "}
              <strong>{ACTIVITIES[selectedActivity].label}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="overview-activity-select" className="text-xs font-medium text-slate-500">
              Activity:
            </label>
            <select
              id="overview-activity-select"
              value={selectedActivity}
              onChange={(e) => onChangeActivity(e.target.value as ActivityId)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {(Object.keys(ACTIVITIES) as ActivityId[]).map((id) => (
                <option key={id} value={id}>
                  {ACTIVITIES[id].label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() =>
                onAskAssistant(
                  `What precautions should I take for ${ACTIVITIES[selectedActivity].label.toLowerCase()} today?`
                )
              }
              className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-600"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Ask AI Assistant
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-3.5 md:grid-cols-2 lg:grid-cols-3">
          {recommendations.map((rec) => (
            <article
              key={rec.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/60"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {rec.title}
                  </h3>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      PRIORITY_STYLES[rec.priority]
                    }`}
                  >
                    {rec.priority}
                  </span>
                </div>
                <p className="mt-2 text-xs font-medium leading-relaxed text-slate-800 dark:text-slate-100">
                  {rec.actionStep}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {rec.reason}
                </p>
              </div>
              <div className="mt-3 border-t border-slate-200/80 pt-2.5 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <div className="font-mono">{rec.relevantContext}</div>
                <div className="mt-0.5 flex items-center justify-between gap-2">
                  <span>Confidence: {rec.confidence}</span>
                </div>
                {rec.uncertaintyNote && (
                  <p className="mt-1 italic text-slate-500 dark:text-slate-400">
                    {rec.uncertaintyNote}
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Six Core Pollutant Concentrations (Explicitly Distinct from AQI) */}
      <section
        aria-labelledby="pollutants-heading"
        className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#101827] sm:p-6"
      >
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="pollutants-heading"
              className="text-lg font-bold tracking-tight text-slate-900 dark:text-white"
            >
              Measured Pollutant Concentrations (μg/m³)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Raw ambient mass concentrations compared to WHO 2021 air quality benchmarks — separate from AQI index numbers.
            </p>
          </div>
          {snapshot.current.dust !== null && snapshot.current.dust !== undefined && (
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              Mineral Dust: {snapshot.current.dust.toFixed(1)} μg/m³ · UV Index:{" "}
              {snapshot.current.uv_index?.toFixed(1) ?? "N/A"}
            </span>
          )}
        </div>

        <div className="mt-4 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {POLLUTANT_ORDER.map((key) => {
            const info = POLLUTANT_GUIDES[key];
            const val = snapshot.current[key];
            const subIdx = snapshot.currentSubIndices[key];
            const ratio = val !== null ? val / info.who24hGuideline : 0;
            const barWidth = Math.min(100, Math.round(ratio * 45));
            const elevated = ratio > 1;

            return (
              <div
                key={key}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                        {info.formula}
                      </span>
                      <span className="ml-1.5 text-xs text-slate-500 dark:text-slate-400">
                        {info.name}
                      </span>
                    </div>
                    {subIdx !== null && (
                      <span className="rounded-md bg-slate-200/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        US Sub-AQI {Math.round(subIdx)}
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className="font-mono text-2xl font-extrabold text-slate-900 dark:text-white">
                      {val !== null ? val.toFixed(1) : "—"}
                    </span>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {info.unit}
                    </span>
                  </div>

                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all ${
                        ratio > 2
                          ? "bg-red-500"
                          : elevated
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                      }`}
                      style={{ width: `${Math.max(4, barWidth)}%` }}
                    />
                  </div>

                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>WHO benchmark: {info.who24hGuideline} {info.unit}</span>
                    {val !== null && (
                      <span
                        className={`font-semibold ${
                          elevated
                            ? "text-amber-700 dark:text-amber-300"
                            : "text-emerald-700 dark:text-emerald-300"
                        }`}
                      >
                        {ratio.toFixed(1)}×
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenPollutantGuide(key)}
                  className="mt-3 inline-flex items-center gap-1 self-start text-xs font-semibold text-sky-700 hover:underline dark:text-sky-400"
                >
                  <span>Why {info.formula} matters</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Hourly Forecast & Best Windows */}
      <ForecastSection
        snapshot={snapshot}
        forecast={forecast}
        indexScale={indexScale}
        darkMode={darkMode}
      />

      {/* Non-medical informational footer note */}
      <div className="flex items-start gap-2 rounded-xl border border-slate-200/80 bg-white/80 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        <span>
          AirAware AI translates atmospheric measurements into practical exposure guidance and is not a substitute for clinical medical advice.
        </span>
      </div>
    </div>
  );
}
