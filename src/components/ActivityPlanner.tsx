"use client";

import React, { useState } from "react";
import {
  Bike,
  Briefcase,
  CheckCircle2,
  Clock,
  Footprints,
  MessageSquareText,
  ShieldAlert,
  TrainFront,
  Trophy,
  Users,
  XCircle,
} from "lucide-react";
import type {
  ActivityId,
  AirQualitySnapshot,
  ForecastAnalysis,
  HealthProfileId,
} from "@/types/airQuality";
import { ACTIVITIES, evaluateActivity } from "@/lib/actionEngine";
import { HEALTH_PROFILES } from "@/lib/aqi";
import { formatWindowRange } from "@/lib/forecastAnalyzer";

interface ActivityPlannerProps {
  snapshot: AirQualitySnapshot;
  forecast: ForecastAnalysis;
  selectedActivity: ActivityId;
  onChangeActivity: (id: ActivityId) => void;
  healthProfile: HealthProfileId;
  onChangeHealthProfile: (id: HealthProfileId) => void;
  onAskAssistant: (prompt: string) => void;
}

const ACTIVITY_ICONS: Record<ActivityId, React.ComponentType<{ className?: string }>> = {
  walking: Footprints,
  running: Footprints,
  cycling: Bike,
  sports: Trophy,
  commuting: TrainFront,
  outdoor_work: Briefcase,
  children_play: Users,
};

const VERDICT_THEME = {
  recommended: {
    badge: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    border: "border-emerald-400/50 dark:border-emerald-700/60",
    Icon: CheckCircle2,
  },
  caution: {
    badge: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
    border: "border-amber-400/50 dark:border-amber-700/60",
    Icon: ShieldAlert,
  },
  modify: {
    badge: "bg-orange-500/15 text-orange-800 dark:text-orange-300",
    border: "border-orange-400/50 dark:border-orange-700/60",
    Icon: ShieldAlert,
  },
  avoid_outdoors: {
    badge: "bg-red-500/15 text-red-700 dark:text-red-300",
    border: "border-red-400/50 dark:border-red-700/60",
    Icon: XCircle,
  },
};

export function ActivityPlanner({
  snapshot,
  forecast,
  selectedActivity,
  onChangeActivity,
  healthProfile,
  onChangeHealthProfile,
  onAskAssistant,
}: ActivityPlannerProps) {
  const [durationMin, setDurationMin] = useState<number>(
    ACTIVITIES[selectedActivity].durationDefaultMin
  );

  function handleSelectActivity(id: ActivityId) {
    onChangeActivity(id);
    setDurationMin(ACTIVITIES[id].durationDefaultMin);
  }

  const evaluation = evaluateActivity(
    snapshot,
    forecast,
    selectedActivity,
    healthProfile,
    durationMin
  );
  const verdictStyle = VERDICT_THEME[evaluation.verdict];
  const VerdictIcon = verdictStyle.Icon;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Activity & Context Controls */}
      <section
        aria-labelledby="activity-selector-heading"
        className="space-y-5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#101827] sm:p-6 lg:col-span-5"
      >
        <div>
          <h2
            id="activity-selector-heading"
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-white"
          >
            Activity Exposure Planner
          </h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            Select your planned outdoor activity, duration, and sensitivity profile to compute a contextual safety verdict for{" "}
            <strong>{snapshot.location.name}</strong>.
          </p>
        </div>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
          {(Object.keys(ACTIVITIES) as ActivityId[]).map((id) => {
            const def = ACTIVITIES[id];
            const Icon = ACTIVITY_ICONS[id];
            const active = selectedActivity === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectActivity(id)}
                className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                  active
                    ? "border-sky-500 bg-sky-50/70 ring-1 ring-sky-500/40 dark:border-sky-400 dark:bg-sky-950/35"
                    : "border-slate-200 bg-slate-50/60 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-slate-700"
                }`}
              >
                <div
                  className={`mt-0.5 rounded-lg p-2 ${
                    active
                      ? "bg-sky-600 text-white dark:bg-sky-500"
                      : "bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {def.label}
                    </span>
                    <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {def.exertion} exertion
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {def.summary}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Duration Slider */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
            <label htmlFor="duration-slider">Planned Outdoor Duration</label>
            <span className="font-mono text-sm text-sky-700 dark:text-sky-300">
              {durationMin} min
            </span>
          </div>
          <input
            id="duration-slider"
            type="range"
            min={15}
            max={240}
            step={15}
            value={durationMin}
            onChange={(e) => setDurationMin(Number(e.target.value))}
            className="mt-2.5 w-full accent-sky-600"
          />
          <div className="mt-1 flex justify-between text-[11px] text-slate-400">
            <span>15 min</span>
            <span>2 hr</span>
            <span>4 hr</span>
          </div>
        </div>

        {/* Sensitivity Context */}
        <div>
          <label
            htmlFor="planner-sensitivity"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            Sensitivity Profile
          </label>
          <select
            id="planner-sensitivity"
            value={healthProfile}
            onChange={(e) => onChangeHealthProfile(e.target.value as HealthProfileId)}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {(Object.keys(HEALTH_PROFILES) as HealthProfileId[]).map((key) => (
              <option key={key} value={key}>
                {HEALTH_PROFILES[key].label}
              </option>
            ))}
          </select>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {HEALTH_PROFILES[healthProfile].description}
          </p>
        </div>
      </section>

      {/* Right: Contextual Evaluation Result */}
      <section
        aria-labelledby="activity-verdict-heading"
        className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs dark:bg-[#101827] sm:p-6 lg:col-span-7 ${verdictStyle.border}`}
      >
        <div className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${verdictStyle.badge}`}
              >
                <VerdictIcon className="h-4 w-4" aria-hidden="true" />
                {evaluation.verdictLabel}
              </span>
              <h2
                id="activity-verdict-heading"
                className="mt-2.5 text-xl font-bold tracking-tight text-slate-900 dark:text-white"
              >
                {evaluation.activityLabel} in {snapshot.location.name}
              </h2>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-right dark:border-slate-800 dark:bg-slate-900">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Exposure Load Score
              </div>
              <div className="font-mono text-2xl font-extrabold text-slate-900 dark:text-white">
                {evaluation.riskScore}
                <span className="text-xs font-normal text-slate-400">/100</span>
              </div>
              <div className="text-[10px] text-slate-400">Activity risk index (not AQI)</div>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            {evaluation.summary}
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/60">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                <Clock className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                Duration &amp; Intensity Guidance
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {evaluation.adjustedDurationTip}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/60">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Best Upcoming Window
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {evaluation.recommendedWindow
                  ? `${formatWindowRange(evaluation.recommendedWindow)} (forecast ~${evaluation.recommendedWindow.avgUsAqi} US AQI)`
                  : "Forecast does not isolate a substantially cleaner daytime slot."}
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Actionable Precautions
            </h3>
            <ul className="mt-2.5 space-y-2">
              {evaluation.precautions.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-200"
                >
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Live US AQI: {snapshot.usAqi ?? "N/A"} · EU AQI: {snapshot.europeanAqi ?? "N/A"} · Informational only
          </span>
          <button
            type="button"
            onClick={() =>
              onAskAssistant(
                `Should I do ${evaluation.activityLabel.toLowerCase()} for ${durationMin} minutes in ${snapshot.location.name} today?`
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-600"
          >
            <MessageSquareText className="h-4 w-4" aria-hidden="true" />
            Discuss in AI Assistant
          </button>
        </div>
      </section>
    </div>
  );
}
