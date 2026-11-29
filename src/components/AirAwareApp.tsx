"use client";

import React, { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import type {
  ActivityId,
  AirQualitySnapshot,
  AssistantMessage,
  CityLocation,
  HealthProfileId,
  IndexScale,
  PollutantKey,
} from "@/types/airQuality";
import {
  createSimulatedSnapshot,
  fetchAirQualitySnapshot,
  PRESET_CITIES,
  reverseGeocodeCoordinates,
} from "@/lib/airQualityApi";
import { analyzeForecast } from "@/lib/forecastAnalyzer";
import { generateRecommendations } from "@/lib/actionEngine";
import { generateContextualAssistantReply } from "@/lib/assistantEngine";
import { HeaderBar } from "@/components/HeaderBar";
import { ProfileAndNavBar, type AppTab } from "@/components/ProfileAndNavBar";
import { DashboardOverview } from "@/components/DashboardOverview";
import { ActivityPlanner } from "@/components/ActivityPlanner";
import { AssistantPanel } from "@/components/AssistantPanel";
import { PollutantGuide } from "@/components/PollutantGuide";

const DEFAULT_CITY = PRESET_CITIES[0]; // New Delhi
const VALID_PROFILES: HealthProfileId[] = [
  "general",
  "respiratory",
  "cardiovascular",
  "children",
  "elderly",
  "athlete",
];

function subscribePrefs(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("airaware-prefs", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("airaware-prefs", callback);
  };
}

function getStoredDarkMode(): boolean {
  try {
    return window.localStorage.getItem("airaware_dark") === "true";
  } catch {
    return false;
  }
}

function getStoredProfile(): HealthProfileId {
  try {
    const val = window.localStorage.getItem("airaware_profile") as HealthProfileId | null;
    return val && VALID_PROFILES.includes(val) ? val : "general";
  } catch {
    return "general";
  }
}

export function AirAwareApp() {
  const [selectedCity, setSelectedCity] = useState<CityLocation>(DEFAULT_CITY);
  const [snapshot, setSnapshot] = useState<AirQualitySnapshot | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [indexScale, setIndexScale] = useState<IndexScale>("us");
  const [activeTab, setActiveTab] = useState<AppTab>("overview");
  const [selectedActivity, setSelectedActivity] = useState<ActivityId>("walking");
  const [focusedPollutant, setFocusedPollutant] = useState<PollutantKey>("pm2_5");
  const [chatHistory, setChatHistory] = useState<AssistantMessage[]>([]);

  const darkMode = useSyncExternalStore(subscribePrefs, getStoredDarkMode, () => false);
  const healthProfile = useSyncExternalStore(
    subscribePrefs,
    getStoredProfile,
    (): HealthProfileId => "general"
  );

  // Sync dark class onto root <html> element
  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  const toggleDarkMode = useCallback(() => {
    try {
      window.localStorage.setItem("airaware_dark", String(!darkMode));
      window.dispatchEvent(new Event("airaware-prefs"));
    } catch {
      // ignore storage errors in restricted environments
    }
  }, [darkMode]);

  const handleProfileChange = useCallback((profile: HealthProfileId) => {
    try {
      window.localStorage.setItem("airaware_profile", profile);
      window.dispatchEvent(new Event("airaware-prefs"));
    } catch {
      // ignore
    }
  }, []);

  const refreshCityData = useCallback((city: CityLocation) => {
    setIsLoading(true);
    setFetchError(null);
    fetchAirQualitySnapshot(city)
      .then((liveData) => {
        setSnapshot(liveData);
      })
      .catch((err) => {
        const reason =
          err instanceof Error ? err.message : "Live air quality API could not be reached.";
        setFetchError(reason);
        setSnapshot((prev) =>
          prev && prev.location.id === city.id && prev.dataMode === "live"
            ? prev
            : createSimulatedSnapshot(city)
        );
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  // Fetch telemetry asynchronously whenever selectedCity changes
  useEffect(() => {
    let cancelled = false;
    fetchAirQualitySnapshot(selectedCity)
      .then((liveData) => {
        if (!cancelled) {
          setSnapshot(liveData);
          setFetchError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          const reason =
            err instanceof Error ? err.message : "Live air quality API could not be reached.";
          setFetchError(reason);
          setSnapshot((prev) =>
            prev && prev.location.id === selectedCity.id && prev.dataMode === "live"
              ? prev
              : createSimulatedSnapshot(selectedCity)
          );
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedCity]);

  const selectCity = useCallback((city: CityLocation) => {
    setLocationError(null);
    setFetchError(null);
    setIsLoading(true);
    setSelectedCity(city);
    setChatHistory([]);
  }, []);

  const forecast = useMemo(() => {
    if (!snapshot) return null;
    return analyzeForecast(snapshot.usAqi, snapshot.hourly);
  }, [snapshot]);

  const recommendations = useMemo(() => {
    if (!snapshot || !forecast) return [];
    return generateRecommendations(snapshot, forecast, selectedActivity, healthProfile);
  }, [snapshot, forecast, selectedActivity, healthProfile]);

  const welcomeMessage = useMemo(() => {
    if (!snapshot || !forecast) return null;
    return generateContextualAssistantReply({
      userText: "What precautions should I take today?",
      snapshot,
      forecast,
      selectedActivity,
      healthProfile,
    });
  }, [snapshot, forecast, selectedActivity, healthProfile]);

  const messages = useMemo(() => {
    if (chatHistory.length > 0) return chatHistory;
    return welcomeMessage ? [welcomeMessage] : [];
  }, [chatHistory, welcomeMessage]);

  const handleUseCurrentLocation = useCallback(() => {
    setLocationError(null);
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationError(
        "Browser geolocation is not supported on this device. Search for your city manually."
      );
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const city = await reverseGeocodeCoordinates(
            position.coords.latitude,
            position.coords.longitude
          );
          selectCity(city);
        } catch {
          setLocationError(
            "Could not resolve city name from coordinates; please search manually."
          );
        } finally {
          setIsLocating(false);
        }
      },
      (geoErr) => {
        setIsLocating(false);
        if (geoErr.code === geoErr.PERMISSION_DENIED) {
          setLocationError(
            "Location permission was denied. You can search any city above or pick a quick preset city."
          );
        } else if (geoErr.code === geoErr.TIMEOUT) {
          setLocationError("Location request timed out. Please search for your city manually.");
        } else {
          setLocationError(
            "Unable to retrieve current GPS location. Please search your city manually."
          );
        }
      },
      { enableHighAccuracy: false, timeout: 9000, maximumAge: 300000 }
    );
  }, [selectCity]);

  const handleSendMessage = useCallback(
    (text: string) => {
      if (!snapshot || !forecast) return;
      const userMsg: AssistantMessage = {
        id: `usr-${Date.now()}`,
        role: "user",
        content: text,
        timestamp: new Date().toISOString(),
      };
      const reply = generateContextualAssistantReply({
        userText: text,
        snapshot,
        forecast,
        selectedActivity,
        healthProfile,
      });
      setChatHistory((prev) => {
        const seed = prev.length === 0 && welcomeMessage ? [welcomeMessage] : prev;
        return [...seed, userMsg, reply];
      });
    },
    [snapshot, forecast, selectedActivity, healthProfile, welcomeMessage]
  );

  const handleAskAssistantFromView = useCallback(
    (prompt: string) => {
      setActiveTab("assistant");
      handleSendMessage(prompt);
    },
    [handleSendMessage]
  );

  const handleOpenPollutantGuide = useCallback((key: PollutantKey) => {
    setFocusedPollutant(key);
    setActiveTab("guide");
  }, []);

  const handleClearChat = useCallback(() => {
    setChatHistory([]);
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      <HeaderBar
        selectedCity={selectedCity}
        onSelectCity={selectCity}
        onUseCurrentLocation={handleUseCurrentLocation}
        isLocating={isLocating}
        locationError={locationError}
        onClearLocationError={() => setLocationError(null)}
        indexScale={indexScale}
        onChangeIndexScale={setIndexScale}
        dataMode={snapshot?.dataMode ?? "live"}
        isLoadingData={isLoading}
        onRefresh={() => refreshCityData(selectedCity)}
        darkMode={darkMode}
        onToggleDarkMode={toggleDarkMode}
      />

      <ProfileAndNavBar
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        healthProfile={healthProfile}
        onChangeHealthProfile={handleProfileChange}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {/* Honest Simulated / API Error Banner */}
        {(fetchError || snapshot?.dataMode === "simulated") && (
          <div
            role="alert"
            className="mb-5 flex flex-col justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 sm:flex-row sm:items-center dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-100"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <div>
                <p className="font-bold">
                  Simulated Fallback Dataset Active (Not Live Atmospheric Telemetry)
                </p>
                <p className="mt-0.5 text-amber-900/90 dark:text-amber-200/90">
                  Live Open-Meteo retrieval failed{fetchError ? ` (${fetchError})` : ""}. Displayed
                  readings are simulated offline demo values so you can still test workflows safely.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => refreshCityData(selectedCity)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-amber-900 px-3.5 py-2 font-semibold text-white transition hover:bg-amber-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
              Retry Live Fetch
            </button>
          </div>
        )}

        {/* Quick City Pills */}
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Quick cities:
          </span>
          {PRESET_CITIES.map((city) => {
            const active = city.id === selectedCity.id;
            return (
              <button
                key={city.id}
                type="button"
                onClick={() => selectCity(city)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  active
                    ? "bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950"
                    : "border border-slate-200 bg-white text-slate-700 hover:border-sky-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                }`}
              >
                {city.name}
              </button>
            );
          })}
        </div>

        {/* Loading Skeleton */}
        {!snapshot || !forecast ? (
          <div className="space-y-4">
            <div className="h-48 animate-pulse rounded-2xl bg-slate-200/80 dark:bg-slate-800/70" />
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="h-36 animate-pulse rounded-2xl bg-slate-200/80 dark:bg-slate-800/70" />
              <div className="h-36 animate-pulse rounded-2xl bg-slate-200/80 dark:bg-slate-800/70" />
              <div className="h-36 animate-pulse rounded-2xl bg-slate-200/80 dark:bg-slate-800/70" />
            </div>
          </div>
        ) : activeTab === "overview" ? (
          <DashboardOverview
            snapshot={snapshot}
            forecast={forecast}
            recommendations={recommendations}
            indexScale={indexScale}
            selectedActivity={selectedActivity}
            onChangeActivity={setSelectedActivity}
            healthProfile={healthProfile}
            darkMode={darkMode}
            onOpenPollutantGuide={handleOpenPollutantGuide}
            onAskAssistant={handleAskAssistantFromView}
          />
        ) : activeTab === "planner" ? (
          <ActivityPlanner
            snapshot={snapshot}
            forecast={forecast}
            selectedActivity={selectedActivity}
            onChangeActivity={setSelectedActivity}
            healthProfile={healthProfile}
            onChangeHealthProfile={handleProfileChange}
            onAskAssistant={handleAskAssistantFromView}
          />
        ) : activeTab === "assistant" ? (
          <AssistantPanel
            snapshot={snapshot}
            forecast={forecast}
            selectedActivity={selectedActivity}
            healthProfile={healthProfile}
            messages={messages}
            onSendMessage={handleSendMessage}
            onClearChat={handleClearChat}
          />
        ) : (
          <PollutantGuide
            snapshot={snapshot}
            focusedPollutant={focusedPollutant}
            onSelectPollutant={setFocusedPollutant}
          />
        )}
      </main>

      {/* Attribution & Privacy Footer */}
      <footer className="border-t border-slate-200/80 bg-white/70 py-4 text-xs text-slate-500 dark:border-slate-800 dark:bg-[#0b1220]/70 dark:text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <strong>AirAware AI</strong> — Environmental data via{" "}
            <a
              href="https://open-meteo.com/en/docs/air-quality-api"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium underline hover:text-slate-800 dark:hover:text-slate-200"
            >
              Open-Meteo Air Quality &amp; Weather APIs
            </a>{" "}
            (Copernicus CAMS, CC BY 4.0).
          </div>
          <div>
            No accounts, no tracking, no diagnostic claims. Location &amp; sensitivity preferences stay in your browser.
          </div>
        </div>
      </footer>
    </div>
  );
}
