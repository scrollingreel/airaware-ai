import type {
  AirQualitySnapshot,
  CityLocation,
  HourlyPoint,
  PollutantReadings,
  PollutantSubIndices,
} from "@/types/airQuality";

export const PRESET_CITIES: CityLocation[] = [
  {
    id: "preset-new-delhi",
    name: "New Delhi",
    country: "India",
    admin1: "Delhi",
    latitude: 28.6139,
    longitude: 77.209,
    timezone: "Asia/Kolkata",
    population: 16787941,
    source: "preset",
  },
  {
    id: "preset-mumbai",
    name: "Mumbai",
    country: "India",
    admin1: "Maharashtra",
    latitude: 19.076,
    longitude: 72.8777,
    timezone: "Asia/Kolkata",
    population: 12442373,
    source: "preset",
  },
  {
    id: "preset-bengaluru",
    name: "Bengaluru",
    country: "India",
    admin1: "Karnataka",
    latitude: 12.9716,
    longitude: 77.5946,
    timezone: "Asia/Kolkata",
    population: 8443675,
    source: "preset",
  },
  {
    id: "preset-london",
    name: "London",
    country: "United Kingdom",
    admin1: "England",
    latitude: 51.5074,
    longitude: -0.1278,
    timezone: "Europe/London",
    population: 8961989,
    source: "preset",
  },
  {
    id: "preset-tokyo",
    name: "Tokyo",
    country: "Japan",
    admin1: "Tokyo",
    latitude: 35.6762,
    longitude: 139.6503,
    timezone: "Asia/Tokyo",
    population: 9733276,
    source: "preset",
  },
  {
    id: "preset-sf",
    name: "San Francisco",
    country: "United States",
    admin1: "California",
    latitude: 37.7749,
    longitude: -122.4194,
    timezone: "America/Los_Angeles",
    population: 873965,
    source: "preset",
  },
];

interface OpenMeteoGeocodeResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
  timezone?: string;
  population?: number;
}

interface OpenMeteoAirQualityResponse {
  latitude: number;
  longitude: number;
  utc_offset_seconds: number;
  timezone: string;
  timezone_abbreviation: string;
  current?: {
    time: string;
    us_aqi?: number | null;
    european_aqi?: number | null;
    pm10?: number | null;
    pm2_5?: number | null;
    carbon_monoxide?: number | null;
    nitrogen_dioxide?: number | null;
    sulphur_dioxide?: number | null;
    ozone?: number | null;
    dust?: number | null;
    uv_index?: number | null;
  };
  hourly?: {
    time: string[];
    us_aqi?: (number | null)[];
    european_aqi?: (number | null)[];
    pm10?: (number | null)[];
    pm2_5?: (number | null)[];
    carbon_monoxide?: (number | null)[];
    nitrogen_dioxide?: (number | null)[];
    sulphur_dioxide?: (number | null)[];
    ozone?: (number | null)[];
    us_aqi_pm2_5?: (number | null)[];
    us_aqi_pm10?: (number | null)[];
    us_aqi_nitrogen_dioxide?: (number | null)[];
    us_aqi_ozone?: (number | null)[];
    us_aqi_sulphur_dioxide?: (number | null)[];
    us_aqi_carbon_monoxide?: (number | null)[];
  };
}

interface OpenMeteoWeatherResponse {
  current?: {
    time: string;
    temperature_2m?: number | null;
    relative_humidity_2m?: number | null;
    wind_speed_10m?: number | null;
    wind_direction_10m?: number | null;
    weather_code?: number | null;
  };
  hourly?: {
    time: string[];
    temperature_2m?: (number | null)[];
    relative_humidity_2m?: (number | null)[];
    wind_speed_10m?: (number | null)[];
  };
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 10000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${new URL(url).hostname}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function searchCities(query: string): Promise<CityLocation[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    trimmed
  )}&count=7&language=en&format=json`;
  const data = await fetchJsonWithTimeout<{ results?: OpenMeteoGeocodeResult[] }>(url, 8000);
  if (!data.results || !Array.isArray(data.results)) return [];
  return data.results.map((item) => ({
    id: `geo-${item.id}`,
    name: item.name,
    country: item.country ?? "Unknown",
    admin1: item.admin1,
    latitude: item.latitude,
    longitude: item.longitude,
    timezone: item.timezone ?? "auto",
    population: item.population,
    source: "search",
  }));
}

export async function reverseGeocodeCoordinates(
  latitude: number,
  longitude: number
): Promise<CityLocation> {
  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude.toFixed(
      4
    )}&longitude=${longitude.toFixed(4)}&localityLanguage=en`;
    const data = await fetchJsonWithTimeout<{
      city?: string;
      locality?: string;
      principalSubdivision?: string;
      countryName?: string;
    }>(url, 6000);

    const name = data.city || data.locality || "Current Location";
    return {
      id: `gps-${latitude.toFixed(2)}-${longitude.toFixed(2)}`,
      name,
      country: data.countryName || "Detected Coordinates",
      admin1: data.principalSubdivision,
      latitude,
      longitude,
      timezone: "auto",
      source: "geolocation",
    };
  } catch {
    return {
      id: `gps-${latitude.toFixed(2)}-${longitude.toFixed(2)}`,
      name: `Location (${latitude.toFixed(2)}, ${longitude.toFixed(2)})`,
      country: "Browser Geolocation",
      latitude,
      longitude,
      timezone: "auto",
      source: "geolocation",
    };
  }
}

function numOrNull(v: number | null | undefined): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

export async function fetchAirQualitySnapshot(
  location: CityLocation
): Promise<AirQualitySnapshot> {
  const lat = location.latitude.toFixed(4);
  const lon = location.longitude.toFixed(4);

  const aqUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}` +
    `&current=us_aqi,european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,dust,uv_index` +
    `&hourly=us_aqi,european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,us_aqi_pm2_5,us_aqi_pm10,us_aqi_nitrogen_dioxide,us_aqi_ozone,us_aqi_sulphur_dioxide,us_aqi_carbon_monoxide` +
    `&timezone=auto&past_hours=6&forecast_hours=48`;

  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code` +
    `&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m` +
    `&timezone=auto&past_hours=6&forecast_hours=48`;

  const [aqRes, weatherRes] = await Promise.allSettled([
    fetchJsonWithTimeout<OpenMeteoAirQualityResponse>(aqUrl, 10000),
    fetchJsonWithTimeout<OpenMeteoWeatherResponse>(weatherUrl, 8000),
  ]);

  if (aqRes.status === "rejected") {
    throw aqRes.reason instanceof Error
      ? aqRes.reason
      : new Error("Failed to load Open-Meteo Air Quality telemetry");
  }

  const aq = aqRes.value;
  if (!aq.current || !aq.hourly?.time) {
    throw new Error("Open-Meteo returned an incomplete air quality payload");
  }

  const weather = weatherRes.status === "fulfilled" ? weatherRes.value : null;

  const weatherHourMap = new Map<
    string,
    { temp: number | null; hum: number | null; wind: number | null }
  >();
  if (weather?.hourly?.time) {
    weather.hourly.time.forEach((t, idx) => {
      weatherHourMap.set(t, {
        temp: numOrNull(weather.hourly?.temperature_2m?.[idx]),
        hum: numOrNull(weather.hourly?.relative_humidity_2m?.[idx]),
        wind: numOrNull(weather.hourly?.wind_speed_10m?.[idx]),
      });
    });
  }

  const observedTimeMs = Date.parse(aq.current.time);
  const hourly: HourlyPoint[] = aq.hourly.time.map((time, idx) => {
    const w = weatherHourMap.get(time);
    const pointMs = Date.parse(time);
    const isPast = !Number.isNaN(observedTimeMs) && !Number.isNaN(pointMs)
      ? pointMs < observedTimeMs - 30 * 60 * 1000
      : idx < 6;

    const readings: PollutantReadings = {
      pm2_5: numOrNull(aq.hourly?.pm2_5?.[idx]),
      pm10: numOrNull(aq.hourly?.pm10?.[idx]),
      ozone: numOrNull(aq.hourly?.ozone?.[idx]),
      nitrogen_dioxide: numOrNull(aq.hourly?.nitrogen_dioxide?.[idx]),
      sulphur_dioxide: numOrNull(aq.hourly?.sulphur_dioxide?.[idx]),
      carbon_monoxide: numOrNull(aq.hourly?.carbon_monoxide?.[idx]),
    };

    const subIndices: PollutantSubIndices = {
      pm2_5: numOrNull(aq.hourly?.us_aqi_pm2_5?.[idx]),
      pm10: numOrNull(aq.hourly?.us_aqi_pm10?.[idx]),
      ozone: numOrNull(aq.hourly?.us_aqi_ozone?.[idx]),
      nitrogen_dioxide: numOrNull(aq.hourly?.us_aqi_nitrogen_dioxide?.[idx]),
      sulphur_dioxide: numOrNull(aq.hourly?.us_aqi_sulphur_dioxide?.[idx]),
      carbon_monoxide: numOrNull(aq.hourly?.us_aqi_carbon_monoxide?.[idx]),
    };

    return {
      time,
      isPast,
      usAqi: numOrNull(aq.hourly?.us_aqi?.[idx]),
      europeanAqi: numOrNull(aq.hourly?.european_aqi?.[idx]),
      readings,
      subIndices,
      temperatureC: w?.temp ?? null,
      humidityPct: w?.hum ?? null,
      windSpeedKmh: w?.wind ?? null,
    };
  });

  // Match closest current hour sub-indices from hourly array
  const currentIdx = hourly.findIndex((p) => !p.isPast);
  const currentHourSub = (currentIdx >= 0 ? hourly[currentIdx] : hourly[0])?.subIndices ?? {
    pm2_5: null,
    pm10: null,
    ozone: null,
    nitrogen_dioxide: null,
    sulphur_dioxide: null,
    carbon_monoxide: null,
  };

  return {
    location,
    observedAt: aq.current.time,
    fetchedAt: new Date().toISOString(),
    utcOffsetSeconds: aq.utc_offset_seconds,
    timezone: aq.timezone,
    timezoneAbbreviation: aq.timezone_abbreviation,
    usAqi: numOrNull(aq.current.us_aqi),
    europeanAqi: numOrNull(aq.current.european_aqi),
    current: {
      pm2_5: numOrNull(aq.current.pm2_5),
      pm10: numOrNull(aq.current.pm10),
      ozone: numOrNull(aq.current.ozone),
      nitrogen_dioxide: numOrNull(aq.current.nitrogen_dioxide),
      sulphur_dioxide: numOrNull(aq.current.sulphur_dioxide),
      carbon_monoxide: numOrNull(aq.current.carbon_monoxide),
      dust: numOrNull(aq.current.dust),
      uv_index: numOrNull(aq.current.uv_index),
    },
    currentSubIndices: currentHourSub,
    weather: {
      temperatureC: numOrNull(weather?.current?.temperature_2m),
      humidityPct: numOrNull(weather?.current?.relative_humidity_2m),
      windSpeedKmh: numOrNull(weather?.current?.wind_speed_10m),
      windDirectionDeg: numOrNull(weather?.current?.wind_direction_10m),
      weatherCode: numOrNull(weather?.current?.weather_code),
    },
    hourly,
    dataMode: "live",
    providerName: "Open-Meteo Air Quality (CAMS)",
    providerAttribution: "Open-Meteo & Copernicus CAMS (CC BY 4.0)",
    weatherAvailable: weatherRes.status === "fulfilled",
  };
}

/**
 * Generates clearly labeled simulated fallback telemetry ONLY when the live provider
 * is unreachable so the user can still explore app workflows offline.
 */
export function createSimulatedSnapshot(location: CityLocation): AirQualitySnapshot {
  const now = new Date();
  const baseDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), 0, 0);
  const toLocalIso = (d: Date) => {
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
      d.getHours()
    )}:00`;
  };

  const hourly: HourlyPoint[] = [];
  for (let offset = -6; offset < 48; offset++) {
    const dt = new Date(baseDate.getTime() + offset * 3600 * 1000);
    const hr = dt.getHours();
    const diurnal = Math.round(Math.sin(((hr - 7) / 24) * Math.PI * 2) * 22);
    const usAqi = Math.max(38, 112 - diurnal);
    const eaqi = Math.max(18, Math.round(usAqi * 0.42));
    const pm25 = Math.round((usAqi * 0.36) * 10) / 10;
    const pm10 = Math.round((pm25 * 1.45) * 10) / 10;
    const ozone = Math.max(25, 65 + Math.round(Math.sin(((hr - 10) / 24) * Math.PI * 2) * 35));
    const no2 = Math.max(14, 34 + (hr >= 8 && hr <= 10 || hr >= 18 && hr <= 21 ? 18 : 0));

    hourly.push({
      time: toLocalIso(dt),
      isPast: offset < 0,
      usAqi,
      europeanAqi: eaqi,
      readings: {
        pm2_5: pm25,
        pm10,
        ozone,
        nitrogen_dioxide: no2,
        sulphur_dioxide: 14.5,
        carbon_monoxide: 520,
      },
      subIndices: {
        pm2_5: usAqi,
        pm10: Math.round(usAqi * 0.65),
        ozone: Math.round(ozone * 0.6),
        nitrogen_dioxide: Math.round(no2 * 0.7),
        sulphur_dioxide: 16,
        carbon_monoxide: 6,
      },
      temperatureC: 24 + Math.round(Math.sin(((hr - 9) / 24) * Math.PI * 2) * 5),
      humidityPct: 58,
      windSpeedKmh: 9 + (hr >= 12 && hr <= 17 ? 5 : 0),
    });
  }

  const nowPoint = hourly[6];
  return {
    location,
    observedAt: nowPoint.time,
    fetchedAt: now.toISOString(),
    utcOffsetSeconds: 0,
    timezone: location.timezone || "UTC",
    timezoneAbbreviation: "SIM",
    usAqi: nowPoint.usAqi,
    europeanAqi: nowPoint.europeanAqi,
    current: { ...nowPoint.readings, dust: 12, uv_index: 2.1 },
    currentSubIndices: nowPoint.subIndices,
    weather: {
      temperatureC: nowPoint.temperatureC,
      humidityPct: nowPoint.humidityPct,
      windSpeedKmh: nowPoint.windSpeedKmh,
      windDirectionDeg: 290,
      weatherCode: 1,
    },
    hourly,
    dataMode: "simulated",
    providerName: "Simulated Offline Demo",
    providerAttribution: "Simulated fallback dataset (live API unavailable)",
    weatherAvailable: true,
  };
}
