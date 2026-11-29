export type IndexScale = "us" | "eaqi";

export type HealthProfileId =
  | "general"
  | "respiratory"
  | "cardiovascular"
  | "children"
  | "elderly"
  | "athlete";

export type ActivityId =
  | "walking"
  | "running"
  | "cycling"
  | "sports"
  | "commuting"
  | "outdoor_work"
  | "children_play";

export type PollutantKey =
  | "pm2_5"
  | "pm10"
  | "ozone"
  | "nitrogen_dioxide"
  | "sulphur_dioxide"
  | "carbon_monoxide";

export interface CityLocation {
  id: string;
  name: string;
  country: string;
  admin1?: string;
  latitude: number;
  longitude: number;
  timezone: string;
  population?: number;
  source: "search" | "preset" | "geolocation";
}

export interface PollutantReadings {
  pm2_5: number | null;
  pm10: number | null;
  ozone: number | null;
  nitrogen_dioxide: number | null;
  sulphur_dioxide: number | null;
  carbon_monoxide: number | null;
  dust?: number | null;
  uv_index?: number | null;
}

export interface PollutantSubIndices {
  pm2_5: number | null;
  pm10: number | null;
  ozone: number | null;
  nitrogen_dioxide: number | null;
  sulphur_dioxide: number | null;
  carbon_monoxide: number | null;
}

export interface WeatherContext {
  temperatureC: number | null;
  humidityPct: number | null;
  windSpeedKmh: number | null;
  windDirectionDeg: number | null;
  weatherCode: number | null;
}

export interface HourlyPoint {
  time: string;
  isPast: boolean;
  usAqi: number | null;
  europeanAqi: number | null;
  readings: PollutantReadings;
  subIndices: PollutantSubIndices;
  temperatureC: number | null;
  humidityPct: number | null;
  windSpeedKmh: number | null;
}

export interface AirQualitySnapshot {
  location: CityLocation;
  observedAt: string;
  fetchedAt: string;
  utcOffsetSeconds: number;
  timezone: string;
  timezoneAbbreviation: string;
  usAqi: number | null;
  europeanAqi: number | null;
  current: PollutantReadings;
  currentSubIndices: PollutantSubIndices;
  weather: WeatherContext;
  hourly: HourlyPoint[];
  dataMode: "live" | "simulated";
  providerName: string;
  providerAttribution: string;
  weatherAvailable: boolean;
}

export interface AqiCategoryInfo {
  scale: IndexScale;
  level: 1 | 2 | 3 | 4 | 5 | 6;
  label: string;
  shortLabel: string;
  summary: string;
  healthGuidance: string;
  colorHex: string;
  badgeBgClass: string;
  badgeTextClass: string;
  ringClass: string;
  accentBorderClass: string;
}

export interface TimeWindow {
  startTime: string;
  endTime: string;
  avgUsAqi: number;
  minUsAqi: number;
  maxUsAqi: number;
  avgEaqi: number | null;
  avgWindKmh: number | null;
  reason: string;
}

export interface ForecastAnalysis {
  trend: "improving" | "worsening" | "persistent_elevated" | "stable" | "insufficient_data";
  trendLabel: string;
  trendSummary: string;
  currentUsAqi: number | null;
  next6hAvgUsAqi: number | null;
  next24hAvgUsAqi: number | null;
  next24hMinUsAqi: number | null;
  next24hMaxUsAqi: number | null;
  bestWindows: TimeWindow[];
  peakRiskWindows: TimeWindow[];
  forecastHoursCount: number;
  uncertaintyNote: string;
}

export type RecommendationPriority = "high" | "medium" | "low";

export interface ActionRecommendation {
  id: string;
  category:
    | "activity"
    | "timing"
    | "mask"
    | "ventilation"
    | "commute"
    | "vulnerable_groups"
    | "indoor";
  title: string;
  priority: RecommendationPriority;
  actionStep: string;
  reason: string;
  relevantContext: string;
  confidence: "High" | "Moderate" | "Context-dependent";
  uncertaintyNote?: string;
}

export interface ActivityEvaluation {
  activityId: ActivityId;
  activityLabel: string;
  verdict: "recommended" | "caution" | "modify" | "avoid_outdoors";
  verdictLabel: string;
  riskScore: number; // 0-100 internal composite decision index (clearly labeled, not AQI)
  summary: string;
  adjustedDurationTip: string;
  recommendedWindow: TimeWindow | null;
  precautions: string[];
}

export interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  grounding?: {
    city: string;
    usAqi: number | null;
    europeanAqi: number | null;
    dominantPollutant: string;
    activityLabel: string;
    healthProfileLabel: string;
    dataMode: "live" | "simulated";
    engineMode: "contextual-rule-engine";
  };
  followUps?: string[];
}
