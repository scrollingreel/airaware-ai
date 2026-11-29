"use client";

import React, { useMemo, useState, useSyncExternalStore } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertCircle,
  Clock,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wind,
} from "lucide-react";
import type {
  AirQualitySnapshot,
  ForecastAnalysis,
  IndexScale,
} from "@/types/airQuality";
import { formatDayHourLabel, formatHourLabel, getAqiCategory } from "@/lib/aqi";
import { formatWindowRange } from "@/lib/forecastAnalyzer";

interface ForecastSectionProps {
  snapshot: AirQualitySnapshot;
  forecast: ForecastAnalysis;
  indexScale: IndexScale;
  darkMode: boolean;
}

type ChartMode = "aqi" | "pollutants";

export function ForecastSection({
  snapshot,
  forecast,
  indexScale,
  darkMode,
}: ForecastSectionProps) {
  const [chartMode, setChartMode] = useState<ChartMode>("aqi");
  const [horizonHours, setHorizonHours] = useState<24 | 48>(24);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const chartData = useMemo(() => {
    const pastPoints = snapshot.hourly.filter((p) => p.isPast);
    const futurePoints = snapshot.hourly.filter((p) => !p.isPast).slice(0, horizonHours);
    const combined = [...pastPoints, ...futurePoints];

    return combined.map((p) => ({
      time: p.time,
      label: formatHourLabel(p.time),
      fullLabel: formatDayHourLabel(p.time),
      phase: p.isPast ? "Recent Modeled" : "Forecast",
      aqi: indexScale === "us" ? p.usAqi : p.europeanAqi,
      usAqi: p.usAqi,
      eaqi: p.europeanAqi,
      pm2_5: p.readings.pm2_5,
      pm10: p.readings.pm10,
      ozone: p.readings.ozone,
      no2: p.readings.nitrogen_dioxide,
      wind: p.windSpeedKmh,
    }));
  }, [snapshot.hourly, horizonHours, indexScale]);

  const nowPointLabel = useMemo(() => {
    const firstFuture = snapshot.hourly.find((p) => !p.isPast);
    return firstFuture ? formatHourLabel(firstFuture.time) : undefined;
  }, [snapshot.hourly]);

  const strokeGrid = darkMode ? "#1e293b" : "#e2e8f0";
  const tickColor = darkMode ? "#94a3b8" : "#475569";
  const primaryCat = getAqiCategory(
    indexScale === "us" ? snapshot.usAqi : snapshot.europeanAqi,
    indexScale
  );

  const TrendIcon =
    forecast.trend === "improving"
      ? TrendingDown
      : forecast.trend === "worsening"
      ? TrendingUp
      : Clock;

  return (
    <section
      aria-labelledby="forecast-heading"
      className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#101827] sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="forecast-heading"
              className="text-lg font-bold tracking-tight text-slate-900 dark:text-white"
            >
              Hourly Air Quality Trend &amp; Forecast
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/12 px-2.5 py-0.5 text-xs font-semibold text-sky-700 dark:text-sky-300">
              <TrendIcon className="h-3.5 w-3.5" aria-hidden="true" />
              {forecast.trendLabel}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {forecast.trendSummary}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Chart metric"
            className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-900"
          >
            <button
              type="button"
              onClick={() => setChartMode("aqi")}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                chartMode === "aqi"
                  ? "bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400"
              }`}
            >
              {indexScale === "us" ? "US AQI" : "EU AQI"}
            </button>
            <button
              type="button"
              onClick={() => setChartMode("pollutants")}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                chartMode === "pollutants"
                  ? "bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400"
              }`}
            >
              Pollutants (μg/m³)
            </button>
          </div>

          <div
            role="group"
            aria-label="Forecast horizon"
            className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-900"
          >
            <button
              type="button"
              onClick={() => setHorizonHours(24)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                horizonHours === 24
                  ? "bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400"
              }`}
            >
              24h
            </button>
            <button
              type="button"
              onClick={() => setHorizonHours(48)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                horizonHours === 48
                  ? "bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400"
              }`}
            >
              48h
            </button>
          </div>
        </div>
      </div>

      {/* Explicit Past Modeled vs Forecast Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
        <span>
          Window shown: <strong>Past 6h (modeled recent)</strong> +{" "}
          <strong>Next {horizonHours}h (forecast)</strong> in{" "}
          <span className="font-mono">{snapshot.timezone}</span>
        </span>
        {forecast.next24hMinUsAqi !== null && forecast.next24hMaxUsAqi !== null && (
          <span className="font-mono">
            24h US AQI span: {Math.round(forecast.next24hMinUsAqi)}–
            {Math.round(forecast.next24hMaxUsAqi)}
          </span>
        )}
      </div>

      {/* Chart Area */}
      <div className="mt-4 h-72 w-full">
        {!mounted ? (
          <div className="h-full w-full animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/60" />
        ) : chartData.length === 0 ? (
          <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-300 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
            Hourly forecast points are unavailable for this location.
          </div>
        ) : chartMode === "aqi" ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 12, right: 12, left: 4, bottom: 0 }}>
              <defs>
                <linearGradient id="aqiGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={primaryCat.colorHex} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={primaryCat.colorHex} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={strokeGrid} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: tickColor, fontSize: 11 }}
                minTickGap={22}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: tickColor, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={38}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: darkMode ? "#0f172a" : "#ffffff",
                  borderColor: darkMode ? "#334155" : "#cbd5e1",
                  borderRadius: "12px",
                  fontSize: "12px",
                  color: darkMode ? "#f8fafc" : "#0f172a",
                }}
                formatter={(val) => [
                  `${val ?? "N/A"} ${indexScale === "us" ? "US AQI" : "EAQI"}`,
                  indexScale === "us" ? "US EPA AQI" : "European AQI",
                ]}
                labelFormatter={(_, payload) => {
                  const row = payload?.[0]?.payload;
                  return row ? `${row.fullLabel} · ${row.phase}` : "";
                }}
              />
              {nowPointLabel && (
                <ReferenceLine
                  x={nowPointLabel}
                  stroke={darkMode ? "#38bdf8" : "#0284c7"}
                  strokeDasharray="4 4"
                  label={{
                    value: "Now",
                    position: "top",
                    fill: darkMode ? "#38bdf8" : "#0284c7",
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                />
              )}
              <Area
                type="monotone"
                dataKey="aqi"
                stroke={primaryCat.colorHex}
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#aqiGradient)"
                connectNulls
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 12, right: 12, left: 6, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={strokeGrid} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: tickColor, fontSize: 11 }}
                minTickGap={22}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: tickColor, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={42}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: darkMode ? "#0f172a" : "#ffffff",
                  borderColor: darkMode ? "#334155" : "#cbd5e1",
                  borderRadius: "12px",
                  fontSize: "12px",
                  color: darkMode ? "#f8fafc" : "#0f172a",
                }}
                labelFormatter={(_, payload) => {
                  const row = payload?.[0]?.payload;
                  return row ? `${row.fullLabel} · ${row.phase}` : "";
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              {nowPointLabel && (
                <ReferenceLine
                  x={nowPointLabel}
                  stroke={darkMode ? "#38bdf8" : "#0284c7"}
                  strokeDasharray="4 4"
                />
              )}
              <Line
                type="monotone"
                dataKey="pm2_5"
                name="PM2.5 (μg/m³)"
                stroke="#ef4444"
                strokeWidth={2}
                dot={false}
                connectNulls
              />
              <Line
                type="monotone"
                dataKey="pm10"
                name="PM10 (μg/m³)"
                stroke="#f59e0b"
                strokeWidth={2}
                dot={false}
                connectNulls
              />
              <Line
                type="monotone"
                dataKey="ozone"
                name="O3 (μg/m³)"
                stroke="#0ea5e9"
                strokeWidth={2}
                dot={false}
                connectNulls
              />
              <Line
                type="monotone"
                dataKey="no2"
                name="NO2 (μg/m³)"
                stroke="#8b5cf6"
                strokeWidth={2}
                dot={false}
                connectNulls
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Best Outdoor Windows & Peak Risk Periods */}
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/25">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Best Daytime Outdoor Windows (Next 36h)
          </div>
          {forecast.bestWindows.length === 0 ? (
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
              No clear low-exposure window could be isolated from available forecast points.
            </p>
          ) : (
            <ul className="mt-2.5 space-y-2">
              {forecast.bestWindows.map((w) => (
                <li
                  key={w.startTime}
                  className="flex flex-col gap-0.5 rounded-lg bg-white/80 px-3 py-2 text-xs shadow-2xs dark:bg-slate-900/70"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {formatWindowRange(w)}
                    </span>
                    <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                      ~{w.avgUsAqi} US AQI
                    </span>
                  </div>
                  <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                    <Wind className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    {w.reason}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-4 dark:border-amber-900/60 dark:bg-amber-950/25">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
            Peak Pollution Periods to Limit (Next 24h)
          </div>
          {forecast.peakRiskWindows.length === 0 ? (
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
              No major spike (&ge;65 US AQI) is projected over the next 24 hours.
            </p>
          ) : (
            <ul className="mt-2.5 space-y-2">
              {forecast.peakRiskWindows.map((w) => (
                <li
                  key={w.startTime}
                  className="flex flex-col gap-0.5 rounded-lg bg-white/80 px-3 py-2 text-xs shadow-2xs dark:bg-slate-900/70"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {formatWindowRange(w)}
                    </span>
                    <span className="font-mono font-semibold text-amber-700 dark:text-amber-300">
                      ~{w.avgUsAqi} US AQI
                    </span>
                  </div>
                  <span className="text-slate-600 dark:text-slate-300">{w.reason}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Forecast Uncertainty Warning */}
      <p className="mt-4 flex items-start gap-2 rounded-xl bg-slate-100 px-3.5 py-2.5 text-xs text-slate-600 dark:bg-slate-900/80 dark:text-slate-300">
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
        <span>{forecast.uncertaintyNote}</span>
      </p>
    </section>
  );
}
