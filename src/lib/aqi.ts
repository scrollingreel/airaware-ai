import type {
  AqiCategoryInfo,
  HealthProfileId,
  IndexScale,
  PollutantKey,
  PollutantReadings,
  PollutantSubIndices,
} from "@/types/airQuality";

export const HEALTH_PROFILES: Record<
  HealthProfileId,
  {
    id: HealthProfileId;
    label: string;
    shortLabel: string;
    description: string;
    riskOffset: number;
  }
> = {
  general: {
    id: "general",
    label: "General Adult",
    shortLabel: "General",
    description: "No disclosed respiratory or cardiovascular sensitivities.",
    riskOffset: 0,
  },
  respiratory: {
    id: "respiratory",
    label: "Asthma / Respiratory Sensitivity",
    shortLabel: "Respiratory",
    description: "Higher sensitivity to PM2.5, ozone, NO2, and SO2 airway irritation.",
    riskOffset: 30,
  },
  cardiovascular: {
    id: "cardiovascular",
    label: "Heart / Cardiovascular Sensitivity",
    shortLabel: "Heart Health",
    description: "Higher sensitivity to fine particulates (PM2.5) and CO during exertion.",
    riskOffset: 25,
  },
  children: {
    id: "children",
    label: "Children & Teens",
    shortLabel: "Children",
    description: "Developing lungs and higher breathing rate relative to body weight.",
    riskOffset: 25,
  },
  elderly: {
    id: "elderly",
    label: "Older Adults (65+)",
    shortLabel: "Seniors 65+",
    description: "Greater sensitivity to prolonged particulate and ozone exposure.",
    riskOffset: 25,
  },
  athlete: {
    id: "athlete",
    label: "High-Intensity Outdoor Training",
    shortLabel: "Athlete",
    description: "Deep, rapid breathing multiplies inhaled pollutant dose outdoors.",
    riskOffset: 20,
  },
};

export function getUsAqiCategory(aqi: number | null): AqiCategoryInfo {
  if (aqi === null || Number.isNaN(aqi)) {
    return {
      scale: "us",
      level: 1,
      label: "Unavailable",
      shortLabel: "N/A",
      summary: "US AQI measurement is currently unavailable for this location.",
      healthGuidance: "Check individual pollutant readings or retry live retrieval.",
      colorHex: "#64748B",
      badgeBgClass: "bg-slate-500/15",
      badgeTextClass: "text-slate-700 dark:text-slate-300",
      ringClass: "ring-slate-400/40",
      accentBorderClass: "border-slate-300 dark:border-slate-700",
    };
  }
  if (aqi <= 50) {
    return {
      scale: "us",
      level: 1,
      label: "Good",
      shortLabel: "Good",
      summary: "Air quality poses little or no risk under standard EPA guidelines.",
      healthGuidance:
        "Normal outdoor activities and natural home ventilation are well supported.",
      colorHex: "#10B981",
      badgeBgClass: "bg-emerald-500/15",
      badgeTextClass: "text-emerald-700 dark:text-emerald-300",
      ringClass: "ring-emerald-500/35",
      accentBorderClass: "border-emerald-500/40",
    };
  }
  if (aqi <= 100) {
    return {
      scale: "us",
      level: 2,
      label: "Moderate",
      shortLabel: "Moderate",
      summary: "Acceptable air quality, though unusually sensitive people may notice symptoms.",
      healthGuidance:
        "Most people can be active outdoors; sensitive groups should monitor exertion and symptoms.",
      colorHex: "#F59E0B",
      badgeBgClass: "bg-amber-500/15",
      badgeTextClass: "text-amber-700 dark:text-amber-300",
      ringClass: "ring-amber-500/35",
      accentBorderClass: "border-amber-500/40",
    };
  }
  if (aqi <= 150) {
    return {
      scale: "us",
      level: 3,
      label: "Unhealthy for Sensitive Groups",
      shortLabel: "Sensitive Risk",
      summary:
        "Children, older adults, and people with asthma, lung, or heart conditions face higher risk.",
      healthGuidance:
        "Sensitive groups should shorten intense outdoor exertion; general public should watch for irritation.",
      colorHex: "#F97316",
      badgeBgClass: "bg-orange-500/15",
      badgeTextClass: "text-orange-700 dark:text-orange-300",
      ringClass: "ring-orange-500/35",
      accentBorderClass: "border-orange-500/40",
    };
  }
  if (aqi <= 200) {
    return {
      scale: "us",
      level: 4,
      label: "Unhealthy",
      shortLabel: "Unhealthy",
      summary: "Everyone may begin to experience irritation or breathing discomfort outdoors.",
      healthGuidance:
        "Move strenuous workouts indoors, limit prolonged outdoor exposure, and wear a well-fitted N95/KN95 if particulate levels are elevated.",
      colorHex: "#EF4444",
      badgeBgClass: "bg-red-500/15",
      badgeTextClass: "text-red-700 dark:text-red-300",
      ringClass: "ring-red-500/35",
      accentBorderClass: "border-red-500/40",
    };
  }
  if (aqi <= 300) {
    return {
      scale: "us",
      level: 5,
      label: "Very Unhealthy",
      shortLabel: "Very Unhealthy",
      summary: "Health alert: risk of respiratory and cardiovascular effects rises for all groups.",
      healthGuidance:
        "Avoid strenuous outdoor activity, keep windows closed, run clean indoor air filtration, and use a fitted respirator outdoors.",
      colorHex: "#9333EA",
      badgeBgClass: "bg-purple-500/15",
      badgeTextClass: "text-purple-700 dark:text-purple-300",
      ringClass: "ring-purple-500/35",
      accentBorderClass: "border-purple-500/40",
    };
  }
  return {
    scale: "us",
    level: 6,
    label: "Hazardous",
    shortLabel: "Hazardous",
    summary: "Emergency air quality conditions affecting the entire population.",
    healthGuidance:
      "Remain indoors with filtered air whenever possible and avoid all non-essential outdoor physical exertion.",
    colorHex: "#9F1239",
    badgeBgClass: "bg-rose-900/20",
    badgeTextClass: "text-rose-800 dark:text-rose-300",
    ringClass: "ring-rose-700/40",
    accentBorderClass: "border-rose-700/45",
  };
}

export function getEuropeanAqiCategory(eaqi: number | null): AqiCategoryInfo {
  if (eaqi === null || Number.isNaN(eaqi)) {
    return {
      ...getUsAqiCategory(null),
      scale: "eaqi",
      summary: "European AQI measurement is currently unavailable.",
    };
  }
  if (eaqi <= 20) {
    return {
      scale: "eaqi",
      level: 1,
      label: "Good (EEA)",
      shortLabel: "Good",
      summary: "EEA index 0–20 indicates clean air with minimal short-term exposure risk.",
      healthGuidance: "Enjoy usual outdoor activities freely.",
      colorHex: "#0EA5E9",
      badgeBgClass: "bg-sky-500/15",
      badgeTextClass: "text-sky-700 dark:text-sky-300",
      ringClass: "ring-sky-500/35",
      accentBorderClass: "border-sky-500/40",
    };
  }
  if (eaqi <= 40) {
    return {
      scale: "eaqi",
      level: 2,
      label: "Fair (EEA)",
      shortLabel: "Fair",
      summary: "EEA index 21–40 indicates generally acceptable air quality.",
      healthGuidance: "Suitable for normal outdoor plans; stay alert if severely sensitive.",
      colorHex: "#10B981",
      badgeBgClass: "bg-emerald-500/15",
      badgeTextClass: "text-emerald-700 dark:text-emerald-300",
      ringClass: "ring-emerald-500/35",
      accentBorderClass: "border-emerald-500/40",
    };
  }
  if (eaqi <= 60) {
    return {
      scale: "eaqi",
      level: 3,
      label: "Moderate (EEA)",
      shortLabel: "Moderate",
      summary: "EEA index 41–60 indicates moderate pollutant buildup.",
      healthGuidance:
        "Sensitive individuals should consider reducing heavy prolonged outdoor exertion.",
      colorHex: "#F59E0B",
      badgeBgClass: "bg-amber-500/15",
      badgeTextClass: "text-amber-700 dark:text-amber-300",
      ringClass: "ring-amber-500/35",
      accentBorderClass: "border-amber-500/40",
    };
  }
  if (eaqi <= 80) {
    return {
      scale: "eaqi",
      level: 4,
      label: "Poor (EEA)",
      shortLabel: "Poor",
      summary: "EEA index 61–80 indicates elevated pollution that can stress airways.",
      healthGuidance:
        "Reduce intense outdoor exercise, especially if you have asthma, heart issues, or are caring for children/seniors.",
      colorHex: "#F97316",
      badgeBgClass: "bg-orange-500/15",
      badgeTextClass: "text-orange-700 dark:text-orange-300",
      ringClass: "ring-orange-500/35",
      accentBorderClass: "border-orange-500/40",
    };
  }
  if (eaqi <= 100) {
    return {
      scale: "eaqi",
      level: 5,
      label: "Very Poor (EEA)",
      shortLabel: "Very Poor",
      summary: "EEA index 81–100 indicates high pollution risk across populations.",
      healthGuidance:
        "Limit outdoor exertion, shift workouts indoors, and prioritize clean indoor air.",
      colorHex: "#EF4444",
      badgeBgClass: "bg-red-500/15",
      badgeTextClass: "text-red-700 dark:text-red-300",
      ringClass: "ring-red-500/35",
      accentBorderClass: "border-red-500/40",
    };
  }
  return {
    scale: "eaqi",
    level: 6,
    label: "Extremely Poor (EEA)",
    shortLabel: "Extremely Poor",
    summary: "EEA index >100 indicates severe pollution levels.",
    healthGuidance: "Avoid strenuous outdoor activity and keep indoor air filtered.",
    colorHex: "#9333EA",
    badgeBgClass: "bg-purple-500/15",
    badgeTextClass: "text-purple-700 dark:text-purple-300",
    ringClass: "ring-purple-500/35",
    accentBorderClass: "border-purple-500/40",
  };
}

export function getAqiCategory(value: number | null, scale: IndexScale): AqiCategoryInfo {
  return scale === "us" ? getUsAqiCategory(value) : getEuropeanAqiCategory(value);
}

const POLLUTANT_LABELS: Record<PollutantKey, string> = {
  pm2_5: "PM2.5",
  pm10: "PM10",
  ozone: "Ozone (O3)",
  nitrogen_dioxide: "Nitrogen Dioxide (NO2)",
  sulphur_dioxide: "Sulphur Dioxide (SO2)",
  carbon_monoxide: "Carbon Monoxide (CO)",
};

export function getDominantPollutant(
  subIndices: PollutantSubIndices,
  readings: PollutantReadings
): {
  key: PollutantKey;
  label: string;
  subIndex: number | null;
  concentration: number | null;
} {
  const entries = (Object.keys(POLLUTANT_LABELS) as PollutantKey[])
    .map((key) => ({
      key,
      label: POLLUTANT_LABELS[key],
      subIndex: subIndices[key],
      concentration: readings[key],
    }))
    .filter((item) => item.subIndex !== null && !Number.isNaN(item.subIndex));

  if (entries.length > 0) {
    entries.sort((a, b) => (b.subIndex ?? 0) - (a.subIndex ?? 0));
    return entries[0];
  }

  // Fallback by WHO guideline ratio if sub-indices are unavailable
  const whoGuidelines: Record<PollutantKey, number> = {
    pm2_5: 15,
    pm10: 45,
    ozone: 100,
    nitrogen_dioxide: 25,
    sulphur_dioxide: 40,
    carbon_monoxide: 4000,
  };

  let bestKey: PollutantKey = "pm2_5";
  let bestRatio = -1;
  for (const key of Object.keys(POLLUTANT_LABELS) as PollutantKey[]) {
    const val = readings[key];
    if (val !== null && val !== undefined) {
      const ratio = val / whoGuidelines[key];
      if (ratio > bestRatio) {
        bestRatio = ratio;
        bestKey = key;
      }
    }
  }

  return {
    key: bestKey,
    label: POLLUTANT_LABELS[bestKey],
    subIndex: subIndices[bestKey] ?? null,
    concentration: readings[bestKey] ?? null,
  };
}

export function formatFreshness(
  observedAtIso: string,
  utcOffsetSeconds?: number,
  nowMs: number = Date.now()
): {
  label: string;
  isStale: boolean;
} {
  let parsed = Number.NaN;
  const hasExplicitTz = /([zZ]|[+-]\d{2}:\d{2})$/.test(observedAtIso);
  if (!hasExplicitTz && typeof utcOffsetSeconds === "number" && Number.isFinite(utcOffsetSeconds)) {
    const asUtcMs = Date.parse(`${observedAtIso}Z`);
    if (!Number.isNaN(asUtcMs)) {
      parsed = asUtcMs - utcOffsetSeconds * 1000;
    }
  } else {
    parsed = Date.parse(observedAtIso);
  }

  if (Number.isNaN(parsed)) {
    return { label: observedAtIso, isStale: false };
  }
  const diffMinutes = Math.round((nowMs - parsed) / 60000);
  if (diffMinutes < -60) {
    return { label: "Local station time", isStale: false };
  }
  if (diffMinutes <= 5) {
    return { label: "Updated just now", isStale: false };
  }
  if (diffMinutes < 60) {
    return { label: `Updated ${diffMinutes}m ago`, isStale: false };
  }
  const hours = Math.round(diffMinutes / 60);
  return {
    label: `Observation ~${hours}h old`,
    isStale: hours > 3,
  };
}

export function formatWindDirection(deg: number | null): string {
  if (deg === null || Number.isNaN(deg)) return "Unknown";
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const idx = Math.round(((deg % 360) + 360) % 360 / 45) % 8;
  return dirs[idx];
}

export function formatHourLabel(isoLocal: string): string {
  // Open-Meteo returns YYYY-MM-DDTHH:MM in location's local timezone
  const match = isoLocal.match(/T(\d{2}):(\d{2})/);
  if (!match) return isoLocal;
  const hour24 = Number(match[1]);
  const period = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12} ${period}`;
}

export function formatDayHourLabel(isoLocal: string): string {
  const parts = isoLocal.split("T");
  if (parts.length !== 2) return isoLocal;
  const datePart = parts[0];
  const [, month, day] = datePart.split("-");
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const monthLabel = months[Number(month) - 1] ?? month;
  return `${monthLabel} ${Number(day)}, ${formatHourLabel(isoLocal)}`;
}
