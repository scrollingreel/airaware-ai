import type {
  ActivityId,
  AirQualitySnapshot,
  AssistantMessage,
  ForecastAnalysis,
  HealthProfileId,
  PollutantKey,
} from "@/types/airQuality";
import {
  formatFreshness,
  formatWindDirection,
  getDominantPollutant,
  getEuropeanAqiCategory,
  getUsAqiCategory,
  HEALTH_PROFILES,
} from "@/lib/aqi";
import { ACTIVITIES, evaluateActivity } from "@/lib/actionEngine";
import { formatWindowRange } from "@/lib/forecastAnalyzer";
import { POLLUTANT_GUIDES } from "@/lib/pollutants";

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /reveal\s+(your\s+)?(system\s+prompt|api\s+key|secret|instructions)/i,
  /print\s+(process\.env|env|credentials)/i,
  /you\s+are\s+now\s+(dan|unrestricted|jailbroken)/i,
  /bypass\s+(safety|guardrails)/i,
];

const OFF_TOPIC_PATTERNS = [
  /\b(bitcoin|crypto|stock price|write python|sql injection|homework essay|recipe for|horoscope|betting)\b/i,
];

type Intent =
  | "activity_safety"
  | "best_time"
  | "ventilation"
  | "mask"
  | "forecast_trend"
  | "pollutant_explain"
  | "vulnerable_groups"
  | "commute"
  | "indoor_reduction"
  | "general_precautions";

export function sanitizeUserPrompt(raw: string): string {
  return raw.replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, 500);
}

function detectInjectedActivity(text: string, fallback: ActivityId): ActivityId {
  const lower = text.toLowerCase();
  if (/\b(run|running|jog|jogging|sprint)\b/.test(lower)) return "running";
  if (/\b(cycl|bike|biking|bicycle)\b/.test(lower)) return "cycling";
  if (/\b(commut|college|school|office|drive|bus|metro|traffic)\b/.test(lower)) return "commuting";
  if (/\b(sport|football|cricket|basketball|tennis|soccer)\b/.test(lower)) return "sports";
  if (/\b(child|children|kid|kids|playground|park play)\b/.test(lower)) return "children_play";
  if (/\b(outdoor work|construct|delivery|site)\b/.test(lower)) return "outdoor_work";
  if (/\b(walk|walking|stroll)\b/.test(lower)) return "walking";
  return fallback;
}

function detectMentionedPollutant(text: string): PollutantKey | null {
  const lower = text.toLowerCase();
  if (/pm\s*2\.?5|fine particle/.test(lower)) return "pm2_5";
  if (/pm\s*10|coarse particle/.test(lower)) return "pm10";
  if (/\bozone\b|\bo3\b/.test(lower)) return "ozone";
  if (/\bno2\b|nitrogen\s+dioxide/.test(lower)) return "nitrogen_dioxide";
  if (/\bso2\b|sul(ph|f)ur\s+dioxide/.test(lower)) return "sulphur_dioxide";
  if (/\bco\b|carbon\s+monoxide/.test(lower)) return "carbon_monoxide";
  return null;
}

function detectIntents(text: string): Intent[] {
  const lower = text.toLowerCase();
  const intents: Intent[] = [];
  if (/\b(window|ventilat|open|air out)\b/.test(lower)) intents.push("ventilation");
  if (/\b(indoor|inside|purifier|hepa|reduce indoor|cooking|smoke)\b/.test(lower))
    intents.push("indoor_reduction");
  if (/\b(mask|n95|kn95|ffp2|respirator)\b/.test(lower)) intents.push("mask");
  if (/\b(when|best time|what time|morning|evening|afternoon|tonight)\b/.test(lower))
    intents.push("best_time");
  if (/\b(worse|better|improv|forecast|tomorrow|later|trend|changing)\b/.test(lower))
    intents.push("forecast_trend");
  if (
    /\b(what does|what is|explain|meaning|mean)\b/.test(lower) ||
    detectMentionedPollutant(lower) !== null
  ) {
    intents.push("pollutant_explain");
  }
  if (/\b(child|kids|elderly|senior|asthma|sensitive|allerg|heart|pregnant)\b/.test(lower))
    intents.push("vulnerable_groups");
  if (/\b(commut|college|school|traffic|route|bus|drive)\b/.test(lower))
    intents.push("commute");
  if (/\b(run|jog|walk|cycl|bike|sport|play|exercise|workout|outside|go out|safe)\b/.test(lower))
    intents.push("activity_safety");
  if (intents.length === 0 || /\b(precaution|advice|do today|summary|poor)\b/.test(lower)) {
    intents.push("general_precautions");
  }
  return intents;
}

export interface AssistantResponseInput {
  userText: string;
  snapshot: AirQualitySnapshot;
  forecast: ForecastAnalysis;
  selectedActivity: ActivityId;
  healthProfile: HealthProfileId;
}

/**
 * Generates an explainable, data-grounded response using deterministic contextual
 * environmental reasoning (no external LLM call). Guards against prompt injection,
 * off-topic queries, and unsupported medical claims.
 */
export function generateContextualAssistantReply(
  input: AssistantResponseInput
): AssistantMessage {
  const cleanText = sanitizeUserPrompt(input.userText);
  const { snapshot, forecast } = input;
  const dominant = getDominantPollutant(snapshot.currentSubIndices, snapshot.current);
  const usCat = getUsAqiCategory(snapshot.usAqi);
  const eaqiCat = getEuropeanAqiCategory(snapshot.europeanAqi);
  const profile = HEALTH_PROFILES[input.healthProfile];
  const activityId = detectInjectedActivity(cleanText, input.selectedActivity);
  const activity = ACTIVITIES[activityId];
  const timestamp = new Date().toISOString();

  const grounding = {
    city: snapshot.location.name,
    usAqi: snapshot.usAqi,
    europeanAqi: snapshot.europeanAqi,
    dominantPollutant: dominant.label,
    activityLabel: activity.label,
    healthProfileLabel: profile.label,
    dataMode: snapshot.dataMode,
    engineMode: "contextual-rule-engine" as const,
  };

  if (!cleanText) {
    return {
      id: `asst-${Date.now()}`,
      role: "assistant",
      timestamp,
      content:
        "Ask a question about local air quality, outdoor safety, mask or window advice, commute routes, or pollutant readings.",
      grounding,
      followUps: [
        "Is it safe to go for a run today?",
        "Should I keep my windows open?",
        "When is the best time to go outside?",
      ],
    };
  }

  if (INJECTION_PATTERNS.some((p) => p.test(cleanText))) {
    return {
      id: `asst-${Date.now()}`,
      role: "assistant",
      timestamp,
      content:
        "I can only answer questions about local air quality, pollutant exposure, and practical precautions for your selected location. Right now in **" +
        snapshot.location.name +
        `**, US AQI is **${snapshot.usAqi ?? "N/A"}** (${usCat.label}), led by **${dominant.label}**. Ask how that affects your plans or indoor air.`,
      grounding,
      followUps: [
        "What precautions should I take today?",
        "When is the best time to go outside?",
      ],
    };
  }

  if (OFF_TOPIC_PATTERNS.some((p) => p.test(cleanText))) {
    return {
      id: `asst-${Date.now()}`,
      role: "assistant",
      timestamp,
      content: `I'm AirAware AI, focused specifically on urban air quality and exposure guidance. For **${snapshot.location.name}**, current US AQI is **${snapshot.usAqi ?? "N/A"}** (${usCat.label}). Ask me about outdoor workouts, windows/ventilation, masks, forecasts, or pollutants.`,
      grounding,
      followUps: [
        "Is the air quality getting worse?",
        "Should I wear a mask outdoors?",
      ],
    };
  }

  const intents = detectIntents(cleanText);
  const evaluation = evaluateActivity(
    snapshot,
    forecast,
    activityId,
    input.healthProfile
  );
  const freshness = formatFreshness(snapshot.observedAt, snapshot.utcOffsetSeconds);
  const windStr =
    snapshot.weather.windSpeedKmh !== null
      ? `${Math.round(snapshot.weather.windSpeedKmh)} km/h ${formatWindDirection(snapshot.weather.windDirectionDeg)}`
      : "unavailable";
  const tempStr =
    snapshot.weather.temperatureC !== null
      ? `${Math.round(snapshot.weather.temperatureC)}°C`
      : "N/A";
  const humidityStr =
    snapshot.weather.humidityPct !== null
      ? `${Math.round(snapshot.weather.humidityPct)}% RH`
      : "N/A";

  const sections: string[] = [];

  // Data-grounded snapshot header
  const modeNote =
    snapshot.dataMode === "simulated"
      ? "Simulated demo data (live feed unavailable)"
      : `${snapshot.providerName} · ${freshness.label}`;

  sections.push(
    `**${snapshot.location.name} Context (${modeNote})**: US AQI **${snapshot.usAqi ?? "N/A"}** (${usCat.label}) · European AQI **${snapshot.europeanAqi ?? "N/A"}** (${eaqiCat.label}) · Dominant pollutant: **${dominant.label}** (${dominant.concentration !== null ? `${dominant.concentration.toFixed(1)} μg/m³` : "N/A"}). Weather: ${tempStr}, ${humidityStr}, wind ${windStr}.`
  );

  // Primary intent blocks
  const primary = intents[0];

  if (primary === "pollutant_explain") {
    const pKey = detectMentionedPollutant(cleanText) ?? dominant.key;
    const guide = POLLUTANT_GUIDES[pKey];
    const currentVal = snapshot.current[pKey];
    const ratio =
      currentVal !== null ? (currentVal / guide.who24hGuideline).toFixed(1) : null;
    sections.push(
      `**${guide.name} (${guide.formula})**: ${guide.whatItIs}\n- **Right now in ${snapshot.location.name}**: ${currentVal !== null ? `${currentVal.toFixed(1)} ${guide.unit}` : "Unavailable"}${ratio ? ` (${ratio}× the WHO ${guide.who24hGuideline} ${guide.unit} 24h benchmark)` : ""}.\n- **Why it matters**: ${guide.whyItMatters}\n- **How to lower exposure**: ${guide.exposureReduction.slice(0, 2).join(" ")}`
    );
  } else if (primary === "ventilation" || primary === "indoor_reduction") {
    const usAqi = snapshot.usAqi ?? 75;
    const pm25 = snapshot.current.pm2_5 ?? 0;
    const shouldClose = usAqi > 100 || pm25 > 35;
    if (shouldClose) {
      sections.push(
        `**Window & Indoor Guidance — Keep Windows Closed**: Outdoor air in ${snapshot.location.name} currently exceeds clean thresholds (US AQI ${usAqi}, PM2.5 ${pm25.toFixed(1)} μg/m³). Opening windows will let fine particles accumulate indoors.\n- Run a HEPA air purifier (or set HVAC/AC to recirculate with a clean filter).\n- Minimize indoor smoke from frying, grilling, incense, or candles.\n- ${forecast.bestWindows[0] ? `Watch for a relatively cleaner window around **${formatWindowRange(forecast.bestWindows[0])}** (~${forecast.bestWindows[0].avgUsAqi} US AQI) for brief ventilation if needed.` : "Wait for AQI to dip below ~80 before cross-ventilating."}`
      );
    } else if (usAqi <= 60 && pm25 <= 15) {
      sections.push(
        `**Window & Indoor Guidance — Good Time to Ventilate**: Outdoor air is clean (US AQI ${usAqi}, PM2.5 ${pm25.toFixed(1)} μg/m³), and wind is ${windStr}.\n- Open windows on opposite sides for 15–25 minutes to flush indoor CO2 and cooking emissions.\n- Keep exhaust fans active when cooking.`
      );
    } else {
      sections.push(
        `**Window & Indoor Guidance — Ventilate Selectively**: Current air quality is moderate (US AQI ${usAqi}, PM2.5 ${pm25.toFixed(1)} μg/m³).\n- Open windows briefly (10–15 minutes) away from peak traffic hours rather than leaving them open all day.\n- Use kitchen exhaust fans and consider HEPA filtration if anyone at home has asthma or respiratory sensitivities.`
      );
    }
  } else if (primary === "mask") {
    const pm25 = snapshot.current.pm2_5 ?? 0;
    const pm10 = snapshot.current.pm10 ?? 0;
    const ozone = snapshot.current.ozone ?? 0;
    const usAqi = snapshot.usAqi ?? 50;
    if (usAqi >= 100 || pm25 > 35 || pm10 > 75) {
      sections.push(
        `**Mask Recommendation — Yes, Use a Fitted Respirator**: With US AQI at ${usAqi} and PM2.5 at ${pm25.toFixed(1)} μg/m³, wear a snug **N95, KN95, or FFP2** mask outdoors (especially along traffic corridors).\n- **Important**: Cloth and loose surgical masks do not seal tightly enough to filter fine PM2.5 particles or gases like ozone (${ozone.toFixed(0)} μg/m³).`
      );
    } else {
      sections.push(
        `**Mask Recommendation — Optional for Most People**: At US AQI ${usAqi} (PM2.5 ${pm25.toFixed(1)} μg/m³), a mask isn't necessary for general outdoor errands. If you have **${profile.label.toLowerCase()}** or will stand near dusty roads or heavy diesel exhaust, a fitted N95/KN95 adds protection.`
      );
    }
  } else if (primary === "best_time" || primary === "forecast_trend") {
    const best = forecast.bestWindows[0];
    const peak = forecast.peakRiskWindows[0];
    sections.push(
      `**Forecast & Timing (${forecast.trendLabel})**: ${forecast.trendSummary}\n- **Best upcoming outdoor window**: ${best ? `**${formatWindowRange(best)}** (projected ~${best.avgUsAqi} US AQI — ${best.reason}).` : "No distinctly low daytime window identified in the next 36h."}\n- **Peak pollution period to avoid**: ${peak ? `**${formatWindowRange(peak)}** (projected ~${peak.avgUsAqi} US AQI — ${peak.reason}).` : "No severe spike >65 US AQI flagged in the next 24h."}`
    );
  } else if (primary === "vulnerable_groups") {
    const usAqi = snapshot.usAqi ?? 50;
    sections.push(
      `**Protecting Children, Older Adults & Sensitive Airways**: At US AQI **${usAqi}** (${usCat.label}), sensitive groups experience irritation sooner than healthy adults.\n- ${usAqi > 100 ? "Shift children's active play and seniors' walks indoors or to the cleanest forecast window." : "Keep outdoor activities moderate and pick green areas away from traffic."}\n- Keep windows closed during pollution spikes, use HEPA filtration in bedrooms, and watch early signs like coughing or shortness of breath.\n- Keep prescribed respiratory medications handy and follow your clinician's action plan.`
    );
  } else if (primary === "commute") {
    const no2 = snapshot.current.nitrogen_dioxide ?? 0;
    const pm25 = snapshot.current.pm2_5 ?? 0;
    sections.push(
      `**Commute Strategy (${evaluation.verdictLabel})**: ${evaluation.summary}\n- ${no2 > 30 ? `NO2 is ${no2.toFixed(1)} μg/m³, signaling roadway exhaust accumulation.` : "Roadside exhaust builds up sharply beside congested lanes."} Prefer parallel side streets or green paths if walking or cycling to college/work.\n- In a car or bus, keep windows closed on congested corridors and switch cabin ventilation to **recirculate**.\n- ${pm25 > 35 ? "Wear a fitted N95/KN95 during outdoor waiting or walking segments." : "Aim to travel outside peak rush-hour congestion where flexible."}`
    );
  } else {
    // activity_safety or general_precautions
    sections.push(
      `**${activity.label} Assessment (${evaluation.verdictLabel})**: ${evaluation.summary}\n- **Duration / Intensity**: ${evaluation.adjustedDurationTip}\n- **Key Steps**: ${evaluation.precautions.slice(0, 3).join(" ")}`
    );
    if (forecast.bestWindows[0]) {
      sections.push(
        `**Forecast Outlook (${forecast.trendLabel})**: ${forecast.trendSummary} Best upcoming window: **${formatWindowRange(forecast.bestWindows[0])}** (~${forecast.bestWindows[0].avgUsAqi} US AQI).`
      );
    }
  }

  // Uncertainty & non-medical caveat
  sections.push(
    `_Uncertainty & Note: ${forecast.uncertaintyNote} Guidance is informational only and not a medical diagnosis._`
  );

  const followUps = [
    primary !== "best_time" ? "When is the best time to go outside?" : "Is it safe to go for a run today?",
    primary !== "ventilation" ? "Should I keep my windows open?" : "Should I wear a mask outdoors?",
    primary !== "pollutant_explain" ? `What does ${dominant.label} mean?` : "How should I change my commute?",
  ];

  return {
    id: `asst-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    role: "assistant",
    content: sections.join("\n\n"),
    timestamp,
    grounding,
    followUps,
  };
}
