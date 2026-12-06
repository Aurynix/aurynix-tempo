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

/** You, timed on an easy and a hard sum. Then the two systems, raced on one preset message (recorded, $0). */
export function Lesson1Demo({ ui }: { ui: LearnUi }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2">
        <SumCard a={2} b={2} ui={ui} accent="text-accent-text" />
        <SumCard a={17} b={24} ui={ui} accent="text-ink" />
      </div>
      <p className="text-xs text-subtle">{ui.sumHint}</p>
      <PresetRace ui={ui} />
    </div>
  );
}

function SumCard({ a, b, ui, accent }: { a: number; b: number; ui: LearnUi; accent: string }) {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [took, setTook] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  function start() {
    setStartedAt(performance.now());
    setTook(null);
    setRevealed(false);
    if (input.current) input.current.value = "";
    // Focus after the input is enabled by this render.
    setTimeout(() => input.current?.focus(), 0);
  }

  return (
    <div className="space-y-3 rounded-tile border border-line bg-surface p-4 shadow-card">
      <div className={`text-center font-mono text-4xl font-extrabold tracking-display ${accent}`} dir="ltr">
        {a} × {b}
      </div>
      <div className="flex items-center gap-2">
        <input
          ref={input}
          inputMode="numeric"
          disabled={startedAt === null || took !== null}
          aria-label={`${ui.sumAnswer}: ${a} × ${b}`}
          placeholder={ui.sumAnswer}
          dir="ltr"
          onChange={(e) => {
            if (startedAt !== null && Number(e.target.value.trim()) === a * b) {
              setTook((performance.now() - startedAt) / 1000);
            }
          }}
          className="w-full rounded-btn border border-line bg-bg px-3 py-2 text-center font-mono text-sm text-ink outline-none focus:border-accent disabled:opacity-50"
        />
        <button
          type="button"
          onClick={start}
          className="shrink-0 rounded-btn border border-line bg-surface-2 px-3 py-2 text-xs font-semibold text-ink-2 hover:border-accent"
        >
          {ui.sumStart}
        </button>
      </div>
      <div className="flex min-h-5 items-center justify-between text-xs">
        {took !== null ? (
          <span className="font-semibold text-live-text">{ui.sumTime.replace("{s}", took.toFixed(1))}</span>
        ) : revealed ? (
          <span className="font-mono text-muted" dir="ltr">
            = {a * b}
          </span>
        ) : (
          <span />
        )}
        {startedAt !== null && took === null && !revealed && (
          <button type="button" onClick={() => setRevealed(true)} className="text-subtle underline hover:text-ink">
            {ui.sumReveal}
          </button>
        )}
      </div>
    </div>
  );
}

function PresetRace({ ui }: { ui: LearnUi }) {
  const { dict } = useI18n();
  const message = dict.scenarios.support.samples[0].text;
  const questions = SCENARIOS.support.questions;
  const [s1, setS1] = useState<PanelState<System1Result>>({ status: "idle" });
  const [s2, setS2] = useState<PanelState<System2Result>>({ status: "idle" });
  const live = useLiveRun();
  const running = s1.status === "running" || s2.status === "running";

  function race() {
    const ac = new AbortController();
    const startedAt = performance.now();
    setS1({ status: "running", startedAt });
    setS2({ status: "running", startedAt });
    const body = { message, scenario: "support" as const };
    live.request<System1Result>(1, body, setS1, { signal: ac.signal, startedAt });
    live.request<System2Result>(2, body, setS2, { signal: ac.signal, startedAt });
  }

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-tile border border-line bg-surface p-4 shadow-card">
        <h3 className="text-sm font-bold text-ink">{ui.raceTitle}</h3>
        <p dir="auto" className="rounded-btn border border-line bg-bg p-3 text-sm text-ink-2">
          {message}
        </p>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={race}
            disabled={running}
            className="rounded-btn bg-accent px-5 py-2.5 text-sm font-semibold text-accent-ink shadow-glow transition hover:bg-accent-hover disabled:opacity-40"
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
