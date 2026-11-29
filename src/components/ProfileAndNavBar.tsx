"use client";

import React from "react";
import {
  Activity,
  BookOpen,
  LayoutDashboard,
  MessageSquareText,
  ShieldAlert,
} from "lucide-react";
import type { HealthProfileId } from "@/types/airQuality";
import { HEALTH_PROFILES } from "@/lib/aqi";

export type AppTab = "overview" | "planner" | "assistant" | "guide";

interface ProfileAndNavBarProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
  healthProfile: HealthProfileId;
  onChangeHealthProfile: (profile: HealthProfileId) => void;
}

const TABS: {
  id: AppTab;
  label: string;
  mobileLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "overview", label: "Dashboard & Forecast", mobileLabel: "Dashboard", icon: LayoutDashboard },
  { id: "planner", label: "Activity Planner", icon: Activity },
  { id: "assistant", label: "AI Assistant", icon: MessageSquareText },
  { id: "guide", label: "Pollutant Guide", icon: BookOpen },
];

export function ProfileAndNavBar({
  activeTab,
  onChangeTab,
  healthProfile,
  onChangeHealthProfile,
}: ProfileAndNavBarProps) {
  const profileKeys = Object.keys(HEALTH_PROFILES) as HealthProfileId[];

  return (
    <div className="border-b border-slate-200/80 bg-white/70 dark:border-slate-800 dark:bg-[#0d1524]/70">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-2.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        {/* Primary Tab Navigation */}
        <nav
          aria-label="Workspace sections"
          className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-1"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                aria-current={active ? "page" : undefined}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition sm:justify-start sm:px-3.5 sm:text-sm ${
                  active
                    ? "bg-sky-600 text-white shadow-xs dark:bg-sky-500"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {tab.mobileLabel ? (
                  <>
                    <span className="truncate sm:hidden">{tab.mobileLabel}</span>
                    <span className="hidden truncate sm:inline">{tab.label}</span>
                  </>
                ) : (
                  <span className="truncate">{tab.label}</span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Voluntary Sensitivity Selector */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <ShieldAlert className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
            Sensitivity profile (local only):
          </span>
          <label htmlFor="health-profile-select" className="sr-only">
            Select health sensitivity profile
          </label>
          <select
            id="health-profile-select"
            value={healthProfile}
            onChange={(e) => onChangeHealthProfile(e.target.value as HealthProfileId)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {profileKeys.map((key) => (
              <option key={key} value={key}>
                {HEALTH_PROFILES[key].label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
