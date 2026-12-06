"use client";

import { useEffect, useRef, useState } from "react";
import type { Attempt, HealthReport, System1Result, System2Result } from "@/lib/schemas";
import { MAX_INPUT_CHARS } from "@/lib/schemas";
import { SCENARIOS, type ScenarioId } from "@/lib/questions";
import { useI18n } from "./I18nProvider";
import { LiveBanner, useLiveRun } from "./live/useLiveRun";
import type { PanelState } from "./Panel";
import { ProviderStatus } from "./ProviderStatus";
import { System1Panel } from "./System1Panel";
import { System2Panel } from "./System2Panel";

async function fetchHealth(): Promise<HealthReport | null> {
  try {
    const res = await fetch("/api/health", { cache: "no-store" });
    return res.ok ? ((await res.json()) as HealthReport) : null;
  } catch {
    return null;
  }
}

export function SplitScreen({ scenarioId = "support" }: { scenarioId?: ScenarioId }) {
  const { dict } = useI18n();
  const scenario = SCENARIOS[scenarioId];
  const copy = dict.scenarios[scenarioId];
  const [message, setMessage] = useState<string>(copy.samples[0].text);
  const [s1, setS1] = useState<PanelState<System1Result>>({ status: "idle" });
  const [s2, setS2] = useState<PanelState<System2Result>>({ status: "idle" });
  const abortRef = useRef<AbortController | null>(null);
  const [health, setHealth] = useState<HealthReport | null>(null);
  const [attempts, setAttempts] = useState<{ 1?: Attempt[]; 2?: Attempt[] }>({});
  const [outage, setOutage] = useState(false);
  const live = useLiveRun();

  useEffect(() => {
    let on = true;
    fetchHealth().then((h) => on && setHealth(h));
    return () => {
      on = false;
    };
  }, []);

  const running = s1.status === "running" || s2.status === "running";

  function run() {
    const text = message.trim();
    if (!text || text.length > MAX_INPUT_CHARS || live.blocked) return;
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    const startedAt = performance.now();
    setS1({ status: "running", startedAt });
    setS2({ status: "running", startedAt });
    setAttempts({});

    // Fire both in parallel, so visitors watch System 1 finish first.
    const body = { message: text, scenario: scenarioId, simulateOutage: outage };
    const track = (system: 1 | 2) => (a: Attempt[] | undefined) => setAttempts((prev) => ({ ...prev, [system]: a }));
    const p1 = live.request<System1Result>(1, body, setS1, { signal: ac.signal, startedAt, onAttempts: track(1) });
    const p2 = live.request<System2Result>(2, body, setS2, { signal: ac.signal, startedAt, onAttempts: track(2) });
    Promise.all([p1, p2]).then(() => {
      fetchHealth().then((h) => h && setHealth(h));
      live.refreshUsage();
    });
  }

  return (
    <div className="space-y-5">
      <div className="space-y-3 rounded-tile border border-line bg-surface p-5 shadow-card">
        <div className="flex flex-wrap gap-2">
          {copy.samples.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => setMessage(s.text)}
              className="rounded-full border border-line bg-surface-2 px-3 py-1 text-xs font-medium text-muted transition hover:border-accent hover:text-accent-text"
            >
              {s.label}
            </button>
          ))}
        </div>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) run();
          }}
          maxLength={MAX_INPUT_CHARS}
          rows={3}
          placeholder={`${copy.inputLabel}…`}
          aria-label={copy.inputLabel}
          dir="auto"
          className="w-full resize-y rounded-btn border border-line bg-bg p-3 text-sm text-ink outline-none transition placeholder:text-subtle focus:border-accent"
        />
        {live.humanCheck}
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs text-subtle" dir="ltr">
            {message.length}/{MAX_INPUT_CHARS}
          </span>
          <button
            type="button"
            onClick={run}
            disabled={!message.trim() || running || live.blocked}
            className="rounded-btn bg-accent px-5 py-2.5 text-sm font-semibold text-accent-ink shadow-glow transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
          >
            {running ? dict.split.racing : dict.split.race}
          </button>
        </div>
      </div>

      <LiveBanner banner={live.banner} usage={live.usage} />

      <ProviderStatus health={health} attempts={attempts} outage={outage} onOutageChange={setOutage} />

      <div className="grid gap-4 md:grid-cols-2">
        <System1Panel state={s1} questions={scenario.questions} />
        <System2Panel state={s2} questions={scenario.questions} />
      </div>
    </div>
  );
}
