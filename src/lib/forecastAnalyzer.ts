import type { ForecastAnalysis, HourlyPoint, TimeWindow } from "@/types/airQuality";
import { formatDayHourLabel } from "@/lib/aqi";

function average(nums: number[]): number | null {
  if (nums.length === 0) return null;
  const total = nums.reduce((acc, v) => acc + v, 0);
  return Math.round((total / nums.length) * 10) / 10;
}

function getLocalHour(isoLocal: string): number {
  const m = isoLocal.match(/T(\d{2}):/);
  return m ? Number(m[1]) : 12;
}

/**
 * Analyzes upcoming hourly air quality forecast points to identify
 * trajectory, best lower-exposure outdoor windows, and peak risk periods.
 */
export function analyzeForecast(
  currentUsAqi: number | null,
  hourly: HourlyPoint[]
): ForecastAnalysis {
  const upcoming = hourly.filter((h) => !h.isPast && h.usAqi !== null);

  if (upcoming.length < 3) {
    return {
      trend: "insufficient_data",
      trendLabel: "Limited Forecast Data",
      trendSummary:
        "Not enough upcoming hourly forecast points are available to reliably project short-term air quality shifts.",
      currentUsAqi,
      next6hAvgUsAqi: null,
      next24hAvgUsAqi: null,
      next24hMinUsAqi: null,
      next24hMaxUsAqi: null,
      bestWindows: [],
      peakRiskWindows: [],
      forecastHoursCount: upcoming.length,
      uncertaintyNote:
        "Forecast visibility is limited; re-check current conditions before heading outdoors.",
    };
  }

  const next6 = upcoming.slice(0, 6);
  const next24 = upcoming.slice(0, 24);
  const next6Values = next6.map((h) => h.usAqi as number);
  const next24Values = next24.map((h) => h.usAqi as number);
  const next6hAvg = average(next6Values);
  const next24hAvg = average(next24Values);
  const next24hMin = Math.min(...next24Values);
  const next24hMax = Math.max(...next24Values);

  const baseline = currentUsAqi ?? next6Values[0];
  const laterSlice = upcoming.slice(6, 18).map((h) => h.usAqi as number);
  const laterAvg = average(laterSlice) ?? next24hAvg ?? baseline;
  const delta = laterAvg - baseline;

  let trend: ForecastAnalysis["trend"] = "stable";
  let trendLabel = "Relatively Steady";
  let trendSummary = `US AQI is projected to remain near ${Math.round(next24hAvg ?? baseline)} over the next 24 hours.`;

  if (delta <= -15) {
    trend = "improving";
    trendLabel = "Improving Ahead";
    trendSummary = `Model forecast shows air quality improving over the next 6–18 hours (moving from ~${Math.round(baseline)} toward ~${Math.round(laterAvg)} US AQI).`;
  } else if (delta >= 15) {
    trend = "worsening";
    trendLabel = "Worsening Trend";
    trendSummary = `Air quality is forecast to worsen later in the day/night (rising from ~${Math.round(baseline)} toward ~${Math.round(laterAvg)} US AQI).`;
  } else if ((next24hAvg ?? baseline) > 120) {
    trend = "persistent_elevated";
    trendLabel = "Persistently Elevated";
    trendSummary = `Pollution is expected to stay elevated (24h average ~${Math.round(next24hAvg ?? baseline)} US AQI) without a strong clean-out window.`;
  }

  // Evaluate sliding 2-hour daytime/evening windows (06:00–21:00) in next 36h for best outdoor timing
  const searchPool = upcoming.slice(0, 36);
  const candidateWindows: TimeWindow[] = [];

  for (let i = 0; i < searchPool.length - 1; i++) {
    const slice = searchPool.slice(i, i + 2);
    const startHour = getLocalHour(slice[0].time);
    const endHour = getLocalHour(slice[1].time);
    const isReasonableDaytime = startHour >= 6 && endHour <= 21;
    if (!isReasonableDaytime) continue;

    const aqiVals = slice.map((p) => p.usAqi as number);
    const eaqiVals = slice
      .map((p) => p.europeanAqi)
      .filter((v): v is number => v !== null);
    const windVals = slice
      .map((p) => p.windSpeedKmh)
      .filter((v): v is number => v !== null);

    const avgAqi = Math.round(aqiVals.reduce((a, b) => a + b, 0) / aqiVals.length);
    const avgWind = average(windVals);

    let reason = `Lowest projected US AQI (~${avgAqi})`;
    if (avgWind !== null && avgWind >= 10) {
      reason += ` aided by ${Math.round(avgWind)} km/h dispersion wind`;
    } else if (startHour >= 6 && startHour <= 10) {
      reason += " before afternoon ozone buildup";
    } else if (startHour >= 14 && startHour <= 17) {
      reason += " during midday boundary-layer mixing";
    }

    candidateWindows.push({
      startTime: slice[0].time,
      endTime: slice[1].time,
      avgUsAqi: avgAqi,
      minUsAqi: Math.min(...aqiVals),
      maxUsAqi: Math.max(...aqiVals),
      avgEaqi: eaqiVals.length ? Math.round(eaqiVals.reduce((a, b) => a + b, 0) / eaqiVals.length) : null,
      avgWindKmh: avgWind,
      reason,
    });
  }

  // Pick top 2 non-overlapping best windows
  const sortedBest = [...candidateWindows].sort((a, b) => a.avgUsAqi - b.avgUsAqi);
  const bestWindows: TimeWindow[] = [];
  for (const w of sortedBest) {
    const overlaps = bestWindows.some(
      (chosen) =>
        Math.abs(Date.parse(chosen.startTime) - Date.parse(w.startTime)) < 3 * 3600 * 1000
    );
    if (!overlaps) {
      bestWindows.push(w);
    }
    if (bestWindows.length >= 2) break;
  }

  // Identify peak risk 2-hour windows across full next 24h
  const all24Windows: TimeWindow[] = [];
  for (let i = 0; i < next24.length - 1; i++) {
    const slice = next24.slice(i, i + 2);
    const aqiVals = slice.map((p) => p.usAqi as number);
    const avgAqi = Math.round(aqiVals.reduce((a, b) => a + b, 0) / aqiVals.length);
    const pm25Avg = average(
      slice.map((p) => p.readings.pm2_5).filter((v): v is number => v !== null)
    );
    const o3Avg = average(
      slice.map((p) => p.readings.ozone).filter((v): v is number => v !== null)
    );
    let reason = `Peak projected US AQI (~${avgAqi})`;
    if (o3Avg !== null && o3Avg >= 110) {
      reason += ` with elevated ozone (~${Math.round(o3Avg)} μg/m³)`;
    } else if (pm25Avg !== null && pm25Avg >= 35) {
      reason += ` driven by PM2.5 (~${Math.round(pm25Avg)} μg/m³)`;
    }
    all24Windows.push({
      startTime: slice[0].time,
      endTime: slice[1].time,
      avgUsAqi: avgAqi,
      minUsAqi: Math.min(...aqiVals),
      maxUsAqi: Math.max(...aqiVals),
      avgEaqi: null,
      avgWindKmh: average(
        slice.map((p) => p.windSpeedKmh).filter((v): v is number => v !== null)
      ),
      reason,
    });
  }

  const sortedPeak = [...all24Windows].sort((a, b) => b.avgUsAqi - a.avgUsAqi);
  const peakRiskWindows: TimeWindow[] = [];
  for (const w of sortedPeak) {
    if (w.avgUsAqi < 65) break;
    const overlaps = peakRiskWindows.some(
      (chosen) =>
        Math.abs(Date.parse(chosen.startTime) - Date.parse(w.startTime)) < 3 * 3600 * 1000
    );
    if (!overlaps) {
      peakRiskWindows.push(w);
    }
    if (peakRiskWindows.length >= 2) break;
  }

  const spread = next24hMax - next24hMin;
  const uncertaintyNote =
    spread >= 50
      ? `Wide 24h swing forecast (${Math.round(next24hMin)}–${Math.round(next24hMax)} US AQI); regional CAMS model forecasts have greater hour-to-hour uncertainty near rush hours and shifting winds.`
      : "Forecast uses regional CAMS atmospheric modeling (~10–40 km grid); localized hotspots near busy intersections, wildfires, or construction can read higher than city-wide averages.";

  return {
    trend,
    trendLabel,
    trendSummary,
    currentUsAqi,
    next6hAvgUsAqi: next6hAvg,
    next24hAvgUsAqi: next24hAvg,
    next24hMinUsAqi: next24hMin,
    next24hMaxUsAqi: next24hMax,
    bestWindows,
    peakRiskWindows,
    forecastHoursCount: upcoming.length,
    uncertaintyNote,
  };
}

export function formatWindowRange(w: TimeWindow): string {
  return `${formatDayHourLabel(w.startTime)} – ${formatDayHourLabel(w.endTime).split(", ")[1] ?? w.endTime}`;
}
