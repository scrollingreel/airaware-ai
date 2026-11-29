import type {
  ActionRecommendation,
  ActivityEvaluation,
  ActivityId,
  AirQualitySnapshot,
  ForecastAnalysis,
  HealthProfileId,
} from "@/types/airQuality";
import { getDominantPollutant, getUsAqiCategory, HEALTH_PROFILES } from "@/lib/aqi";
import { formatWindowRange } from "@/lib/forecastAnalyzer";

export interface ActivityDefinition {
  id: ActivityId;
  label: string;
  exertion: "low" | "moderate" | "high";
  durationDefaultMin: number;
  exposureFactor: number; // reflects breathing rate + proximity to traffic/ground dust
  trafficSensitive: boolean;
  summary: string;
}

export const ACTIVITIES: Record<ActivityId, ActivityDefinition> = {
  walking: {
    id: "walking",
    label: "Walking",
    exertion: "low",
    durationDefaultMin: 30,
    exposureFactor: 1.0,
    trafficSensitive: true,
    summary: "Light-to-moderate pace outdoor walking.",
  },
  running: {
    id: "running",
    label: "Running",
    exertion: "high",
    durationDefaultMin: 40,
    exposureFactor: 1.35,
    trafficSensitive: true,
    summary: "High ventilation cardio increasing total inhaled pollutant dose.",
  },
  cycling: {
    id: "cycling",
    label: "Cycling",
    exertion: "high",
    durationDefaultMin: 45,
    exposureFactor: 1.35,
    trafficSensitive: true,
    summary: "Elevated breathing rate often adjacent to vehicle emissions.",
  },
  sports: {
    id: "sports",
    label: "Outdoor Sports",
    exertion: "high",
    durationDefaultMin: 60,
    exposureFactor: 1.3,
    trafficSensitive: false,
    summary: "Sustained field or court play with repeated sprints.",
  },
  commuting: {
    id: "commuting",
    label: "Commuting",
    exertion: "low",
    durationDefaultMin: 40,
    exposureFactor: 1.15,
    trafficSensitive: true,
    summary: "Transit, walking, or driving along busy urban corridors.",
  },
  outdoor_work: {
    id: "outdoor_work",
    label: "Outdoor Work",
    exertion: "moderate",
    durationDefaultMin: 180,
    exposureFactor: 1.25,
    trafficSensitive: true,
    summary: "Extended multi-hour outdoor shift raising cumulative dose.",
  },
  children_play: {
    id: "children_play",
    label: "Children Playing Outdoors",
    exertion: "moderate",
    durationDefaultMin: 45,
    exposureFactor: 1.3,
    trafficSensitive: false,
    summary: "Active outdoor play with higher respiratory sensitivity in children.",
  },
};

export function evaluateActivity(
  snapshot: AirQualitySnapshot,
  forecast: ForecastAnalysis,
  activityId: ActivityId,
  healthProfileId: HealthProfileId,
  durationMinutes?: number
): ActivityEvaluation {
  const activity = ACTIVITIES[activityId];
  const profile = HEALTH_PROFILES[healthProfileId];
  const baseAqi = snapshot.usAqi ?? 75;
  const effectiveDuration = durationMinutes ?? activity.durationDefaultMin;
  const durationMultiplier = effectiveDuration >= 90 ? 1.15 : effectiveDuration <= 20 ? 0.88 : 1.0;

  // Combine US AQI, health sensitivity offset, exertion multiplier, and traffic NO2 bump
  const no2 = snapshot.current.nitrogen_dioxide ?? 0;
  const trafficBoost = activity.trafficSensitive && no2 > 40 ? 12 : 0;

  // Composite decision score (0-100), normalized against AQI 250 ceiling
  const rawExposure = (baseAqi * activity.exposureFactor * durationMultiplier + profile.riskOffset + trafficBoost) / 2.5;
  const riskScore = Math.max(0, Math.min(100, Math.round(rawExposure)));

  const dominant = getDominantPollutant(snapshot.currentSubIndices, snapshot.current);
  const bestWindow = forecast.bestWindows[0] ?? null;

  let verdict: ActivityEvaluation["verdict"] = "recommended";
  let verdictLabel = "Good to Go";
  let summary = `${activity.label} carries low air-quality risk right now for ${profile.label.toLowerCase()} in ${snapshot.location.name}.`;
  let adjustedDurationTip = `Standard ${effectiveDuration}-minute session is fine.`;

  if (riskScore >= 72 || baseAqi >= 200) {
    verdict = "avoid_outdoors";
    verdictLabel = "Move Indoors";
    summary = `Current air quality (US AQI ${snapshot.usAqi ?? "N/A"}, led by ${dominant.label}) makes ${activity.label.toLowerCase()} risky, especially for ${profile.label.toLowerCase()}.`;
    adjustedDurationTip =
      "Shift this session indoors with clean filtered air, or keep essential outdoor time under 15 minutes.";
  } else if (riskScore >= 48 || baseAqi >= 135) {
    verdict = "modify";
    verdictLabel = "Modify & Shorten";
    summary = `Elevated ${dominant.label} increases respiratory load during ${activity.label.toLowerCase()}. Reduce intensity or shift timing.`;
    adjustedDurationTip = `Shorten from ${effectiveDuration} min to ${Math.max(15, Math.round(effectiveDuration * 0.5))} min at lower intensity, or move indoors.`;
  } else if (riskScore >= 28 || baseAqi >= 75) {
    verdict = "caution";
    verdictLabel = "Proceed with Caution";
    summary = `Moderate exposure risk for ${activity.label.toLowerCase()}. Manageable for most, but pace exertion and pick cleaner routes.`;
    adjustedDurationTip =
      profile.riskOffset > 0
        ? `Keep intensity moderate and consider trimming to ~${Math.max(20, Math.round(effectiveDuration * 0.75))} min.`
        : `Normal ${effectiveDuration}-minute duration is reasonable; monitor breathing comfort.`;
  }

  const precautions: string[] = [];
  if (dominant.key === "pm2_5" || dominant.key === "pm10") {
    if (baseAqi > 100) {
      precautions.push(
        `Wear a well-fitted N95/KN95/FFP2 mask for light outdoor travel (${dominant.label} is ${dominant.concentration ?? "elevated"} μg/m³).`
      );
    }
  }
  if (dominant.key === "ozone") {
    precautions.push(
      "Avoid midday/afternoon sun peaks when ground-level ozone surges; early morning or post-sunset is cleaner."
    );
  }
  if (activity.trafficSensitive && no2 > 30) {
    precautions.push(
      `NO2 is ${Math.round(no2)} μg/m³ — choose parks, greenways, or side streets at least one block off busy roads.`
    );
  }
  if (bestWindow && bestWindow.avgUsAqi + 10 < baseAqi) {
    precautions.push(
      `Cleaner window forecast: ${formatWindowRange(bestWindow)} (~${bestWindow.avgUsAqi} US AQI).`
    );
  }
  if (profile.id === "respiratory") {
    precautions.push(
      "Keep prescribed rescue medication accessible and pause immediately if coughing, wheezing, or chest tightness occurs."
    );
  } else if (profile.id === "children" || activityId === "children_play") {
    precautions.push(
      "Encourage frequent water breaks and lower-intensity play away from idling pickup traffic."
    );
  } else if (precautions.length === 0) {
    precautions.push("Stay hydrated and avoid lingering directly behind idling vehicle exhaust.");
  }

  return {
    activityId,
    activityLabel: activity.label,
    verdict,
    verdictLabel,
    riskScore,
    summary,
    adjustedDurationTip,
    recommendedWindow: bestWindow,
    precautions,
  };
}

export function generateRecommendations(
  snapshot: AirQualitySnapshot,
  forecast: ForecastAnalysis,
  activityId: ActivityId,
  healthProfileId: HealthProfileId
): ActionRecommendation[] {
  const recs: ActionRecommendation[] = [];
  const usAqi = snapshot.usAqi ?? 50;
  const cat = getUsAqiCategory(snapshot.usAqi);
  const dominant = getDominantPollutant(snapshot.currentSubIndices, snapshot.current);
  const pm25 = snapshot.current.pm2_5 ?? 0;
  const pm10 = snapshot.current.pm10 ?? 0;
  const ozone = snapshot.current.ozone ?? 0;
  const no2 = snapshot.current.nitrogen_dioxide ?? 0;
  const wind = snapshot.weather.windSpeedKmh;
  const profile = HEALTH_PROFILES[healthProfileId];
  const evaluation = evaluateActivity(snapshot, forecast, activityId, healthProfileId);
  const bestWindow = forecast.bestWindows[0] ?? null;

  // 1. Activity decision recommendation
  recs.push({
    id: "rec-activity",
    category: "activity",
    title: `${evaluation.activityLabel}: ${evaluation.verdictLabel}`,
    priority:
      evaluation.verdict === "avoid_outdoors" || evaluation.verdict === "modify"
        ? "high"
        : evaluation.verdict === "caution"
        ? "medium"
        : "low",
    actionStep: evaluation.adjustedDurationTip,
    reason: evaluation.summary,
    relevantContext: `US AQI ${snapshot.usAqi ?? "N/A"} (${cat.label}) · Dominant: ${dominant.label}`,
    confidence: snapshot.dataMode === "live" ? "High" : "Context-dependent",
    uncertaintyNote:
      "Based on regional modeled AQI; street-level pollution near dense traffic may be higher.",
  });

  // 2. Timing optimization from forecast
  if (bestWindow) {
    const improves = bestWindow.avgUsAqi + 8 < usAqi;
    recs.push({
      id: "rec-timing",
      category: "timing",
      title: improves
        ? `Target Cleaner Window (${formatWindowRange(bestWindow)})`
        : `Optimal Forecast Window (${formatWindowRange(bestWindow)})`,
      priority: improves && usAqi > 90 ? "high" : "medium",
      actionStep: improves
        ? `Plan outdoor errands or exercise around ${formatWindowRange(bestWindow)}, when US AQI is forecast near ${bestWindow.avgUsAqi}.`
        : `Conditions remain around ~${bestWindow.avgUsAqi} US AQI during ${formatWindowRange(bestWindow)}, the lowest daytime projection.`,
      reason: bestWindow.reason,
      relevantContext: `${forecast.trendLabel} · 24h range ${Math.round(forecast.next24hMinUsAqi ?? usAqi)}–${Math.round(forecast.next24hMaxUsAqi ?? usAqi)} US AQI`,
      confidence: "Moderate",
      uncertaintyNote: forecast.uncertaintyNote,
    });
  }

  // 3. Ventilation & Indoor Air recommendation
  const shouldKeepClosed = usAqi > 100 || pm25 > 35;
  const goodToVentilate = usAqi <= 60 && pm25 <= 15;
  recs.push({
    id: "rec-ventilation",
    category: "ventilation",
    title: shouldKeepClosed
      ? "Keep Windows Closed & Filter Indoor Air"
      : goodToVentilate
      ? "Cross-Ventilate Indoors Now"
      : "Use Selective Short Ventilation",
    priority: shouldKeepClosed ? "high" : "medium",
    actionStep: shouldKeepClosed
      ? "Close exterior windows and run a HEPA purifier or fan recirculation mode; avoid indoor smoke from cooking or candles."
      : goodToVentilate
      ? `Open opposite windows for 15–20 minutes to refresh indoor air${wind !== null ? ` (current breeze: ${Math.round(wind)} km/h)` : ""}.`
      : "Ventilate briefly during the lowest-AQI window rather than keeping windows open during rush hours.",
    reason: shouldKeepClosed
      ? `Outdoor PM2.5 (${Math.round(pm25)} μg/m³) and US AQI (${usAqi}) will degrade indoor air if windows stay open.`
      : goodToVentilate
      ? "Outdoor air is currently cleaner than typical indoor CO2/cooking buildup."
      : "Moderate outdoor pollutant levels benefit from brief, timed ventilation rather than all-day open windows.",
    relevantContext: `PM2.5 ${pm25.toFixed(1)} μg/m³${wind !== null ? ` · Wind ${Math.round(wind)} km/h` : ""}`,
    confidence: "High",
  });

  // 4. Mask guidance (specific to particle vs gas pollutants)
  if (pm25 > 35 || pm10 > 75 || usAqi > 100) {
    const onlyOzoneHigh = ozone > 120 && pm25 < 25 && pm10 < 50;
    recs.push({
      id: "rec-mask",
      category: "mask",
      title: onlyOzoneHigh
        ? "Reschedule Rather Than Relying on a Dust Mask"
        : "Wear a Fitted N95 / KN95 / FFP2 Mask Outdoors",
      priority: usAqi >= 150 || profile.riskOffset > 0 ? "high" : "medium",
      actionStep: onlyOzoneHigh
        ? "Standard particulate masks do not filter ozone gas; reduce midday exposure time instead."
        : "Use a snug-fitting N95, KN95, or FFP2 respirator without gaps around the nose bridge during commutes or outdoor exposure.",
      reason: onlyOzoneHigh
        ? `Current risk is led by ozone (${Math.round(ozone)} μg/m³), a gas that passes through standard particulate masks.`
        : `Cloth or loose surgical masks do not reliably block fine PM2.5 particles (${pm25.toFixed(1)} μg/m³).`,
      relevantContext: `PM2.5 ${pm25.toFixed(1)} μg/m³ · PM10 ${pm10.toFixed(1)} μg/m³ · O3 ${ozone.toFixed(0)} μg/m³`,
      confidence: "High",
    });
  }

  // 5. Commute & Route optimization
  if (activityId === "commuting" || activityId === "walking" || activityId === "cycling" || no2 > 30) {
    recs.push({
      id: "rec-commute",
      category: "commute",
      title: no2 > 40 ? "Shift Away From High-Traffic Roads" : "Optimize Your Route Exposure",
      priority: no2 > 50 ? "high" : "low",
      actionStep:
        no2 > 40
          ? "Pick parallel side streets, bike paths, or park corridors away from arterial traffic, and keep vehicle A/C on recirculate."
          : "Prefer shaded, low-traffic streets over congested intersections when walking or cycling.",
      reason:
        "Traffic-linked NO2 and brake/exhaust particles drop substantially even one block away from major highways.",
      relevantContext: `NO2 ${no2.toFixed(1)} μg/m³ · CO ${(snapshot.current.carbon_monoxide ?? 0).toFixed(0)} μg/m³`,
      confidence: "High",
    });
  }

  // 6. Vulnerable groups guidance
  if (profile.riskOffset > 0 || usAqi > 100) {
    recs.push({
      id: "rec-vulnerable",
      category: "vulnerable_groups",
      title: "Extra Protection for Sensitive Groups",
      priority: usAqi >= 120 || profile.riskOffset >= 25 ? "high" : "medium",
      actionStep:
        "Keep children, older adults, and people with asthma or heart conditions indoors during peak hours; monitor symptoms and follow personal clinician plans.",
      reason:
        "Sensitive airways and developing lungs absorb a higher relative burden from particulates and oxidant gases.",
      relevantContext: `Active profile: ${profile.label}`,
      confidence: "High",
      uncertaintyNote:
        "Informational guidance only — not a medical diagnosis. Consult a healthcare professional for personal symptoms.",
    });
  }

  return recs;
}
