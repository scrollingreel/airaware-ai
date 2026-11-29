"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Loader2,
  MapPin,
  Moon,
  Navigation,
  RefreshCw,
  Search,
  Sun,
  X,
  AlertTriangle,
  Radio,
} from "lucide-react";
import type { CityLocation, IndexScale } from "@/types/airQuality";
import { PRESET_CITIES, searchCities } from "@/lib/airQualityApi";
import { AirAwareLogo } from "@/components/AirAwareLogo";

interface HeaderBarProps {
  selectedCity: CityLocation;
  onSelectCity: (city: CityLocation) => void;
  onUseCurrentLocation: () => void;
  isLocating: boolean;
  locationError: string | null;
  onClearLocationError: () => void;
  indexScale: IndexScale;
  onChangeIndexScale: (scale: IndexScale) => void;
  dataMode: "live" | "simulated";
  isLoadingData: boolean;
  onRefresh: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

export function HeaderBar({
  selectedCity,
  onSelectCity,
  onUseCurrentLocation,
  isLocating,
  locationError,
  onClearLocationError,
  indexScale,
  onChangeIndexScale,
  dataMode,
  isLoadingData,
  onRefresh,
  darkMode,
  onToggleDarkMode,
}: HeaderBarProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CityLocation[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsSearching(true);
      setSearchError(null);
      try {
        const matches = await searchCities(trimmed);
        if (!cancelled) {
          setResults(matches);
          setActiveIndex(matches.length > 0 ? 0 : -1);
          setDropdownOpen(true);
        }
      } catch {
        if (!cancelled) {
          setResults([]);
          setSearchError("City lookup failed — check network or select a preset city.");
        }
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    }, 280);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  function commitSelection(city: CityLocation) {
    onSelectCity(city);
    setQuery("");
    setResults([]);
    setDropdownOpen(false);
    setActiveIndex(-1);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    const list = query.trim().length >= 2 ? results : PRESET_CITIES;
    if (!dropdownOpen && (e.key === "ArrowDown" || e.key === "Enter")) {
      setDropdownOpen(true);
      return;
    }
    if (e.key === "Escape") {
      setDropdownOpen(false);
      return;
    }
    if (e.key === "ArrowDown" && list.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % list.length);
    } else if (e.key === "ArrowUp" && list.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? list.length - 1 : prev - 1));
    } else if (e.key === "Enter" && activeIndex >= 0 && list[activeIndex]) {
      e.preventDefault();
      commitSelection(list[activeIndex]);
    }
  }

  const shownList = query.trim().length >= 2 ? results : PRESET_CITIES;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-[#0b1220]/90">
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Brand + Live Status */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <AirAwareLogo className="h-9 w-9 shrink-0 shadow-sm" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                    AirAware AI
                  </span>
                  {dataMode === "live" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                      <Radio className="h-3 w-3" aria-hidden="true" />
                      Live CAMS
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                      <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                      Simulated Demo
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Urban Air Quality &amp; Exposure Intelligence
                </p>
              </div>
            </div>

            {/* Mobile utility actions */}
            <div className="flex items-center gap-1.5 lg:hidden">
              <button
                type="button"
                onClick={onRefresh}
                disabled={isLoadingData}
                aria-label="Refresh air quality data"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <RefreshCw className={`h-4 w-4 ${isLoadingData ? "animate-spin" : ""}`} />
              </button>
              <button
                type="button"
                onClick={onToggleDarkMode}
                aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Search Combobox + Geolocation */}
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center lg:max-w-2xl">
            <div ref={containerRef} className="relative flex-1">
              <label htmlFor="city-search-input" className="sr-only">
                Search for a city
              </label>
              <div className="relative flex items-center">
                <Search
                  className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="city-search-input"
                  type="text"
                  role="combobox"
                  aria-expanded={dropdownOpen}
                  aria-controls="city-search-listbox"
                  aria-autocomplete="list"
                  value={query}
                  onFocus={() => setDropdownOpen(true)}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setQuery(nextVal);
                    if (nextVal.trim().length < 2) {
                      setResults([]);
                      setSearchError(null);
                      setIsSearching(false);
                    }
                    setDropdownOpen(true);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder={`Search city (active: ${selectedCity.name})...`}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-9 text-sm text-slate-900 placeholder-slate-500 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder-slate-400 dark:focus:bg-slate-800"
                />
                {isSearching ? (
                  <Loader2
                    className="absolute right-3 h-4 w-4 animate-spin text-sky-600 dark:text-sky-400"
                    aria-label="Searching cities"
                  />
                ) : (dropdownOpen || query.length > 0) ? (
                  <button
                    type="button"
                    aria-label="Close city search"
                    onClick={() => {
                      setQuery("");
                      setResults([]);
                      setDropdownOpen(false);
                    }}
                    className="absolute right-2.5 rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>

              {dropdownOpen && (
                <div
                  id="city-search-listbox"
                  role="listbox"
                  aria-label="City results"
                  className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900"
                >
                  <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {query.trim().length >= 2
                      ? "Geocoding Search Results"
                      : "Quick Select Cities"}
                  </div>
                  {searchError && (
                    <div className="px-3 py-2 text-xs text-red-600 dark:text-red-400">
                      {searchError}
                    </div>
                  )}
                  {!searchError && query.trim().length >= 2 && !isSearching && shownList.length === 0 && (
                    <div className="px-3 py-2.5 text-xs text-slate-500 dark:text-slate-400">
                      No matching cities found for &ldquo;{query.trim()}&rdquo;.
                    </div>
                  )}
                  {shownList.map((city, idx) => {
                    const isActive = idx === activeIndex;
                    const isSelected = city.id === selectedCity.id;
                    return (
                      <button
                        key={city.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => commitSelection(city)}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition ${
                          isActive
                            ? "bg-sky-50 text-sky-900 dark:bg-sky-900/40 dark:text-sky-100"
                            : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                        }`}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="font-medium">{city.name}</span>
                          <span className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {[city.admin1, city.country].filter(Boolean).join(", ")}
                          </span>
                        </span>
                        <span className="ml-2 shrink-0 font-mono text-[11px] text-slate-400">
                          {city.latitude.toFixed(2)}, {city.longitude.toFixed(2)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onUseCurrentLocation}
              disabled={isLocating}
              title="Request browser permission to detect your current city"
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-sky-400 hover:bg-sky-50/60 hover:text-sky-800 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-sky-500 dark:hover:bg-slate-700"
            >
              {isLocating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Navigation className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
              )}
              <span>{isLocating ? "Locating..." : "Use My Location"}</span>
            </button>
          </div>

          {/* Index Scale Switcher + Desktop Utilities */}
          <div className="flex items-center justify-between gap-2 lg:justify-end">
            <div
              role="group"
              aria-label="Primary AQI scale"
              className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-900"
            >
              <button
                type="button"
                onClick={() => onChangeIndexScale("us")}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  indexScale === "us"
                    ? "bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                }`}
              >
                US AQI (0–500)
              </button>
              <button
                type="button"
                onClick={() => onChangeIndexScale("eaqi")}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  indexScale === "eaqi"
                    ? "bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                }`}
              >
                EU AQI (0–100+)
              </button>
            </div>

            <div className="hidden items-center gap-1.5 lg:flex">
              <button
                type="button"
                onClick={onRefresh}
                disabled={isLoadingData}
                title="Refresh telemetry"
                aria-label="Refresh air quality data"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <RefreshCw className={`h-4 w-4 ${isLoadingData ? "animate-spin" : ""}`} />
              </button>
              <button
                type="button"
                onClick={onToggleDarkMode}
                title={darkMode ? "Light appearance" : "Dark appearance"}
                aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Geolocation Error Banner */}
        {locationError && (
          <div
            role="alert"
            className="mt-2.5 flex items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-200"
          >
            <span>{locationError}</span>
            <button
              type="button"
              onClick={onClearLocationError}
              className="shrink-0 font-semibold underline hover:no-underline"
            >
              Dismiss
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
