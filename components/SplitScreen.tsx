"use client";

import { useEffect, useRef, useState } from "react";
import type { ApiError, Attempt, HealthReport, System1Result, System2Result } from "@/lib/schemas";
import { MAX_INPUT_CHARS } from "@/lib/schemas";
import { SCENARIOS, type ScenarioId } from "@/lib/questions";
import { useI18n } from "./I18nProvider";
import type { PanelState } from "./Panel";
import { ProviderStatus } from "./ProviderStatus";
import { Turnstile } from "./Turnstile";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";
import { System1Panel } from "./System1Panel";
import { System2Panel } from "./System2Panel";

type CallError = Error & { attempts?: Attempt[]; code?: ApiError["code"] };

async function call<T>(
  path: string,
  body: { message: string; scenario: ScenarioId; simulateOutage: boolean },
  signal: AbortSignal,
): Promise<T> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  const data = (await res.json().catch(() => ({ error: "Unexpected response" }))) as T | ApiError;
  if (!res.ok || (data && typeof data === "object" && "error" in data)) {
    const err: CallError = new Error((data as ApiError).error ?? `Request failed (${res.status})`);
    err.attempts = (data as ApiError).attempts;
    err.code = (data as ApiError).code;
    throw err;
  }
  return data as T;
}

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
  // Without a Turnstile site key the check is off and visitors can race straight away.
  const [human, setHuman] = useState(!SITE_KEY);
  const [widgetKey, setWidgetKey] = useState(0);

  useEffect(() => {
    let live = true;
    fetchHealth().then((h) => live && setHealth(h));
    return () => {
      live = false;
    };
  }, []);

  const running = s1.status === "running" || s2.status === "running";
  const needCheck = (e: CallError) => {
    // Cookie expired or missing: show the widget again.
    if (e.code === "turnstile") {
      setHuman(false);
      setWidgetKey((k) => k + 1);
    }
  };

  function run() {
    const text = message.trim();
    if (!text || text.length > MAX_INPUT_CHARS || !human) return;
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    const startedAt = performance.now();
    setS1({ status: "running", startedAt });
    setS2({ status: "running", startedAt });
    setAttempts({});

    // Fire both in parallel, so visitors watch System 1 finish first.
    const body = { message: text, scenario: scenarioId, simulateOutage: outage };
    const fail = (e: unknown) => {
      if (e instanceof Error && e.name === "AbortError") return null;
      const code = (e as CallError).code;
      if (code === "rate_limit") return dict.split.rateLimited;
      if (code === "turnstile") return dict.split.verifyAgain;
      return String((e as Error).message ?? e);
    };
    const track = (system: 1 | 2, a: Attempt[] | undefined) => setAttempts((prev) => ({ ...prev, [system]: a }));
    const p1 = call<System1Result>("/api/system1", body, ac.signal)
      .then((result) => { setS1({ status: "done", result }); track(1, result.attempts); })
      .catch((e: CallError) => { const m = fail(e); if (m) { setS1({ status: "error", error: m }); track(1, e.attempts); needCheck(e); } });
    const p2 = call<System2Result>("/api/system2", body, ac.signal)
      .then((result) => { setS2({ status: "done", result }); track(2, result.attempts); })
      .catch((e: CallError) => { const m = fail(e); if (m) { setS2({ status: "error", error: m }); track(2, e.attempts); needCheck(e); } });
    Promise.all([p1, p2]).then(() => fetchHealth().then((h) => h && setHealth(h)));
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
        {!human && SITE_KEY && (
          <div className="flex flex-wrap items-center gap-3">
            <Turnstile key={widgetKey} siteKey={SITE_KEY} onVerified={() => setHuman(true)} />
            <span className="text-xs text-subtle">{dict.split.verifyHint}</span>
          </div>
        )}
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs text-subtle" dir="ltr">
            {message.length}/{MAX_INPUT_CHARS}
          </span>
          <button
            type="button"
            onClick={run}
            disabled={!message.trim() || running || !human}
            className="rounded-btn bg-accent px-5 py-2.5 text-sm font-semibold text-accent-ink shadow-glow transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
          >
            {running ? dict.split.racing : dict.split.race}
          </button>
        </div>
      </div>

      <ProviderStatus health={health} attempts={attempts} outage={outage} onOutageChange={setOutage} />

      <div className="grid gap-4 md:grid-cols-2">
        <System1Panel state={s1} questions={scenario.questions} />
        <System2Panel state={s2} questions={scenario.questions} />
      </div>
    </div>
  );
}
