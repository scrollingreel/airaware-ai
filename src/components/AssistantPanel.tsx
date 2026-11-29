"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Bot,
  Cpu,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
} from "lucide-react";
import type {
  ActivityId,
  AirQualitySnapshot,
  AssistantMessage,
  ForecastAnalysis,
  HealthProfileId,
} from "@/types/airQuality";
import { getDominantPollutant, HEALTH_PROFILES } from "@/lib/aqi";
import { ACTIVITIES } from "@/lib/actionEngine";

interface AssistantPanelProps {
  snapshot: AirQualitySnapshot;
  forecast: ForecastAnalysis;
  selectedActivity: ActivityId;
  healthProfile: HealthProfileId;
  messages: AssistantMessage[];
  onSendMessage: (text: string) => void;
  onClearChat: () => void;
}

const SUGGESTED_QUESTIONS = [
  "Is it safe to go for a run today?",
  "Should I walk to college?",
  "When is the best time to go outside?",
  "Should I keep my windows open?",
  "Is the air quality getting worse?",
  "What does PM2.5 mean?",
  "Should I wear a mask outdoors?",
  "How can I protect children or elderly relatives?",
];

function renderFormattedText(content: string) {
  return content.split("\n\n").map((block, bIdx) => {
    const lines = block.split("\n");
    return (
      <div key={bIdx} className="space-y-1">
        {lines.map((line, lIdx) => {
          const parts = line.split(/(\*\*[^*]+\*\*|_[^_]+_)/g);
          return (
            <p key={lIdx} className="leading-relaxed">
              {parts.map((part, pIdx) => {
                if (part.startsWith("**") && part.endsWith("**")) {
                  return (
                    <strong key={pIdx} className="font-semibold text-slate-900 dark:text-white">
                      {part.slice(2, -2)}
                    </strong>
                  );
                }
                if (part.startsWith("_") && part.endsWith("_")) {
                  return (
                    <em key={pIdx} className="text-slate-500 dark:text-slate-400">
                      {part.slice(1, -1)}
                    </em>
                  );
                }
                return <React.Fragment key={pIdx}>{part}</React.Fragment>;
              })}
            </p>
          );
        })}
      </div>
    );
  });
}

export function AssistantPanel({
  snapshot,
  selectedActivity,
  healthProfile,
  messages,
  onSendMessage,
  onClearChat,
}: AssistantPanelProps) {
  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const dominant = getDominantPollutant(snapshot.currentSubIndices, snapshot.current);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
    setDraft("");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Grounding Context & Suggested Prompts */}
      <aside className="space-y-4 lg:col-span-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#101827]">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Active Grounding Context
            </h2>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Powered by our transparent <strong>Contextual Rule-Based Intelligence Engine</strong> grounded in real retrieved telemetry (no external LLM API key configured in this static deployment).
          </p>

          <dl className="mt-3.5 space-y-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-900/70">
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">City</dt>
              <dd className="font-semibold text-slate-900 dark:text-white">
                {snapshot.location.name}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">US AQI / EU AQI</dt>
              <dd className="font-mono font-semibold text-slate-900 dark:text-white">
                {snapshot.usAqi ?? "N/A"} / {snapshot.europeanAqi ?? "N/A"}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Lead Pollutant</dt>
              <dd className="font-semibold text-slate-900 dark:text-white">{dominant.label}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Selected Activity</dt>
              <dd className="font-semibold text-slate-900 dark:text-white">
                {ACTIVITIES[selectedActivity].label}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Profile</dt>
              <dd className="font-semibold text-slate-900 dark:text-white">
                {HEALTH_PROFILES[healthProfile].shortLabel}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#101827]">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Sparkles className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
            Common Questions
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onSendMessage(q)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-left text-xs font-medium text-slate-700 transition hover:border-sky-400 hover:bg-sky-50/70 hover:text-sky-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-sky-500 dark:hover:bg-slate-800"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Right: Conversational Assistant */}
      <section
        aria-label="AirAware AI Assistant Conversation"
        className="flex h-[620px] flex-col rounded-2xl border border-slate-200/90 bg-white shadow-xs dark:border-slate-800 dark:bg-[#101827] lg:col-span-8"
      >
        {/* Chat Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-600 text-white dark:bg-sky-500">
              <Bot className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                AirAware Environmental Assistant
              </h2>
              <p className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                <ShieldCheck className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                Grounded in {snapshot.dataMode === "live" ? "live Open-Meteo" : "simulated demo"} data · Non-diagnostic
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClearChat}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {messages.map((msg) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={msg.id}
                className={`flex gap-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}
              >
                <div
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                    isUser
                      ? "bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900"
                      : "bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300"
                  }`}
                >
                  {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                </div>

                <div
                  className={`max-w-[85%] space-y-2 rounded-2xl px-4 py-3 text-xs sm:text-sm ${
                    isUser
                      ? "bg-sky-600 text-white dark:bg-sky-500"
                      : "border border-slate-200/80 bg-slate-50/90 text-slate-700 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-200"
                  }`}
                >
                  {isUser ? (
                    <p>{msg.content}</p>
                  ) : (
                    <>
                      <div className="space-y-2.5">{renderFormattedText(msg.content)}</div>
                      {msg.followUps && msg.followUps.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-2">
                          {msg.followUps.map((f) => (
                            <button
                              key={f}
                              type="button"
                              onClick={() => onSendMessage(f)}
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-sky-700 transition hover:border-sky-400 hover:bg-sky-50 dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300 dark:hover:border-sky-500"
                            >
                              {f}
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
          <div ref={endRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-slate-200 p-3.5 dark:border-slate-800"
        >
          <div className="flex items-center gap-2">
            <label htmlFor="assistant-chat-input" className="sr-only">
              Ask an air quality question
            </label>
            <input
              id="assistant-chat-input"
              type="text"
              maxLength={500}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`Ask about ${snapshot.location.name} air quality, running, windows, masks, or PM2.5...`}
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-sky-500 focus:bg-white focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:bg-slate-800"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label="Send question"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-4 text-xs font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-sky-500 dark:hover:bg-sky-600"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
