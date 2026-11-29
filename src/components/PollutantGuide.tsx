"use client";

import React from "react";
import { AlertCircle, CheckCircle2, Info, ShieldCheck } from "lucide-react";
import type { AirQualitySnapshot, PollutantKey } from "@/types/airQuality";
import { POLLUTANT_GUIDES, POLLUTANT_ORDER } from "@/lib/pollutants";

interface PollutantGuideProps {
  snapshot: AirQualitySnapshot;
  focusedPollutant: PollutantKey;
  onSelectPollutant: (key: PollutantKey) => void;
}

export function PollutantGuide({
  snapshot,
  focusedPollutant,
  onSelectPollutant,
}: PollutantGuideProps) {
  const activeGuide = POLLUTANT_GUIDES[focusedPollutant];
  const currentVal = snapshot.current[focusedPollutant];
  const subIdx = snapshot.currentSubIndices[focusedPollutant];
  const whoRatio = currentVal !== null ? currentVal / activeGuide.who24hGuideline : null;

  return (
    <div className="space-y-6">
      {/* Index Scale Comparison Card */}
      <section
        aria-labelledby="index-scale-guide"
        className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#101827] sm:p-6"
      >
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-600 dark:text-sky-400" />
          <div>
            <h2
              id="index-scale-guide"
              className="text-base font-bold text-slate-900 dark:text-white"
            >
              Understanding Index Scales vs. Pollutant Concentrations
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Air quality indices convert raw chemical or particle measurements (in{" "}
              <span className="font-mono">μg/m³</span>) onto standardized health-risk scales.{" "}
              <strong>US EPA AQI (0–500)</strong> uses 24-hour rolling breakpoints for PM2.5/PM10 and 8-hour ozone, whereas{" "}
              <strong>European EEA AQI (0–100+)</strong> reflects hourly concentration bands across five pollutants. AirAware AI displays both indices separately and never mixes their numerical scales.
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Pollutant Selector List */}
        <div className="space-y-2.5 lg:col-span-4">
          {POLLUTANT_ORDER.map((key) => {
            const g = POLLUTANT_GUIDES[key];
            const val = snapshot.current[key];
            const active = key === focusedPollutant;
            const ratio = val !== null ? val / g.who24hGuideline : null;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelectPollutant(key)}
                className={`flex w-full items-center justify-between rounded-xl border p-4 text-left transition ${
                  active
                    ? "border-sky-500 bg-sky-50/70 ring-1 ring-sky-500/40 dark:border-sky-400 dark:bg-sky-950/40"
                    : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#101827] dark:hover:border-slate-700"
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                      {g.formula}
                    </span>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {g.name}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    WHO 24h/8h benchmark: {g.who24hGuideline} {g.unit}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                    {val !== null ? `${val.toFixed(1)}` : "—"}
                  </div>
                  {ratio !== null && (
                    <div
                      className={`text-[11px] font-semibold ${
                        ratio > 1
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-emerald-600 dark:text-emerald-400"
                      }`}
                    >
                      {ratio.toFixed(1)}× WHO
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Detailed Explainer */}
        <article className="space-y-5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#101827] sm:p-6 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-sky-700 dark:text-sky-400">
                {activeGuide.formula} · Ambient Pollutant Explainer
              </span>
              <h3 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                {activeGuide.name}
              </h3>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-right dark:border-slate-800 dark:bg-slate-900">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Current in {snapshot.location.name}
              </div>
              <div className="font-mono text-lg font-extrabold text-slate-900 dark:text-white">
                {currentVal !== null ? `${currentVal.toFixed(1)} ${activeGuide.unit}` : "Unavailable"}
              </div>
              {subIdx !== null && (
                <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  US EPA Sub-AQI: {Math.round(subIdx)}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                What it is
              </h4>
              <p className="mt-1">{activeGuide.whatItIs}</p>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Why it matters for daily exposure
              </h4>
              <p className="mt-1">{activeGuide.whyItMatters}</p>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                {activeGuide.whoNote}
                {whoRatio !== null
                  ? ` — Current level in ${snapshot.location.name} is ${whoRatio.toFixed(1)}× this reference benchmark.`
                  : ""}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/60">
                <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  <AlertCircle className="h-3.5 w-3.5 text-amber-500" />
                  Common Urban Sources
                </h4>
                <ul className="mt-2.5 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  {activeGuide.commonSources.map((src) => (
                    <li key={src} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                      <span>{src}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Ways to Reduce Exposure
                </h4>
                <ul className="mt-2.5 space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
                  {activeGuide.exposureReduction.map((step) => (
                    <li key={step} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
