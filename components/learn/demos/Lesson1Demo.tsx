"use client";

import { useRef, useState } from "react";
import type { LearnUi } from "@/lib/learn";
import { SCENARIOS } from "@/lib/questions";
import type { System1Result, System2Result } from "@/lib/schemas";
import { useI18n } from "../../I18nProvider";
import { LiveBanner, useLiveRun } from "../../live/useLiveRun";
import type { PanelState } from "../../Panel";
import { System1Panel } from "../../System1Panel";
import { System2Panel } from "../../System2Panel";

/**
 * Lesson 1: race both systems on a sample support message. Samples are answered from recordings
 * of the real models, so this lesson is free and never asks for the human check.
 */
export function Lesson1Demo({ ui }: { ui: LearnUi }) {
  const { dict } = useI18n();
  const samples = dict.scenarios.support.samples;
  const questions = SCENARIOS.support.questions;
  const [pick, setPick] = useState(0);
  const [s1, setS1] = useState<PanelState<System1Result>>({ status: "idle" });
  const [s2, setS2] = useState<PanelState<System2Result>>({ status: "idle" });
  const abortRef = useRef<AbortController | null>(null);
  const live = useLiveRun();
  const running = s1.status === "running" || s2.status === "running";

  function race(i = pick) {
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    const startedAt = performance.now();
    setS1({ status: "running", startedAt });
    setS2({ status: "running", startedAt });
    const body = { message: samples[i].text, scenario: "support" as const };
    live.request<System1Result>(1, body, setS1, { signal: ac.signal, startedAt });
    live.request<System2Result>(2, body, setS2, { signal: ac.signal, startedAt });
  }

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-tile border border-line bg-surface p-4 shadow-card">
        <div className="flex flex-wrap gap-2">
          {samples.map((s, i) => (
            <button
              key={s.label}
              type="button"
              aria-pressed={i === pick}
              onClick={() => {
                setPick(i);
                setS1({ status: "idle" });
                setS2({ status: "idle" });
              }}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                i === pick ? "border-accent bg-accent-soft text-accent-text" : "border-line bg-surface-2 text-muted hover:border-accent"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
        <p dir="auto" className="rounded-btn border border-line bg-bg p-3 text-sm text-ink-2">
          {samples[pick].text}
        </p>
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-subtle">{ui.raceNote}</span>
          <button
            type="button"
            onClick={() => race()}
            disabled={running}
            className="shrink-0 rounded-btn bg-accent px-5 py-2.5 text-sm font-semibold text-accent-ink shadow-glow transition hover:bg-accent-hover disabled:opacity-40"
          >
            {running ? ui.racing : ui.race}
          </button>
        </div>
      </div>
      <LiveBanner banner={live.banner} usage={live.usage} />
      <div className="grid gap-4 md:grid-cols-2">
        <System1Panel state={s1} questions={questions} />
        <System2Panel state={s2} questions={questions} />
      </div>
    </div>
  );
}
