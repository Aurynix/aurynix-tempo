"use client";

import { useEffect, useRef, useState } from "react";
import type { ApiError, Attempt, DemoReason, HealthReport, System1Result, System2Result } from "@/lib/schemas";
import { MAX_INPUT_CHARS } from "@/lib/schemas";
import { SCENARIOS, type ScenarioId } from "@/lib/questions";
import { useI18n } from "./I18nProvider";
import type { PanelState } from "./Panel";
import { ProviderStatus } from "./ProviderStatus";
import { Turnstile } from "./Turnstile";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";
import { System1Panel } from "./System1Panel";
import { System2Panel } from "./System2Panel";

type CallError = Error & Pick<ApiError, "attempts" | "code" | "retryAfterS" | "window" | "example">;
type Usage = { demo: DemoReason | null; perVisitor: { hour: number; day: number } };
type Banner = { kind: "demo"; reason: DemoReason } | { kind: "limit"; window: "hour" | "day"; minutes: number } | null;

/** A live answer, or (in demo mode) a recorded one with the reason. */
async function call<T>(
  path: string,
  body: { message: string; scenario: ScenarioId; simulateOutage: boolean },
  signal: AbortSignal,
): Promise<{ result: T | null; demo?: DemoReason }> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  const data = (await res.json().catch(() => ({ error: "Unexpected response" }))) as T | ApiError;
  if (!res.ok || (data && typeof data === "object" && "error" in data)) {
    const err: CallError = new Error((data as ApiError).error ?? `Request failed (${res.status})`);
    Object.assign(err, data as ApiError);
    throw err;
  }
  if (data && typeof data === "object" && "demo" in data) {
    const d = data as unknown as { demo: DemoReason; result: T | null };
    return { result: d.result, demo: d.demo };
  }
  return { result: data as T };
}

async function fetchUsage(): Promise<Usage | null> {
  try {
    const res = await fetch("/api/usage", { cache: "no-store" });
    return res.ok ? ((await res.json()) as Usage) : null;
  } catch {
    return null;
  }
}

/** Recorded/cached answers arrive instantly: hold them back to their original latency so the race still reads right. */
function replay(result: { latencyMs: number; source?: string }, startedAt: number): Promise<void> {
  if (result.source === "live") return Promise.resolve();
  const wait = Math.max(0, result.latencyMs - (performance.now() - startedAt));
  return new Promise((r) => setTimeout(r, wait));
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
  const [usage, setUsage] = useState<Usage | null>(null);
  const [banner, setBanner] = useState<Banner>(null);

  useEffect(() => {
    let live = true;
    fetchHealth().then((h) => live && setHealth(h));
    fetchUsage().then((u) => {
      if (!live || !u) return;
      setUsage(u);
      if (u.demo) setBanner({ kind: "demo", reason: u.demo });
    });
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
    if (!text || text.length > MAX_INPUT_CHARS || (!human && banner?.kind !== "demo")) return;
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    const startedAt = performance.now();
    setS1({ status: "running", startedAt });
    setS2({ status: "running", startedAt });
    setAttempts({});

    // Fire both in parallel, so visitors watch System 1 finish first.
    const body = { message: text, scenario: scenarioId, simulateOutage: outage };
    const track = (system: 1 | 2, a: Attempt[] | undefined) => setAttempts((prev) => ({ ...prev, [system]: a }));
    // Demo mode skips the human check: nothing live is called.
    const demoNow = banner?.kind === "demo";
    if (!demoNow) setBanner(null);

    function handle<T extends { latencyMs: number; source?: string; attempts: Attempt[] }>(
      system: 1 | 2,
      set: (s: PanelState<T>) => void,
    ) {
      return call<T>(`/api/system${system}`, body, ac.signal)
        .then(async ({ result, demo }) => {
          if (demo) setBanner({ kind: "demo", reason: demo });
          if (!result) return set({ status: "error", error: dict.split.demoNoRecording });
          await replay(result, startedAt);
          if (ac.signal.aborted) return;
          set({ status: "done", result });
          track(system, result.attempts);
        })
        .catch((e: CallError) => {
          if (e.name === "AbortError") return;
          if (e.code === "rate_limit") {
            setBanner({ kind: "limit", window: e.window ?? "hour", minutes: Math.ceil((e.retryAfterS ?? 60) / 60) });
            // Show the recorded example rather than an empty panel.
            if (e.example) return set({ status: "done", result: e.example as T });
            return set({ status: "error", error: dict.split.rateLimited });
          }
          if (e.code === "turnstile") {
            set({ status: "error", error: dict.split.verifyAgain });
            needCheck(e);
          } else {
            set({ status: "error", error: String(e.message ?? e) });
          }
          track(system, e.attempts);
        });
    }
    const p1 = handle<System1Result>(1, setS1);
    const p2 = handle<System2Result>(2, setS2);
    Promise.all([p1, p2]).then(() => {
      fetchHealth().then((h) => h && setHealth(h));
      fetchUsage().then((u) => u && setUsage(u));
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
        {!human && SITE_KEY && banner?.kind !== "demo" && (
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
            disabled={!message.trim() || running || (!human && banner?.kind !== "demo")}
            className="rounded-btn bg-accent px-5 py-2.5 text-sm font-semibold text-accent-ink shadow-glow transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
          >
            {running ? dict.split.racing : dict.split.race}
          </button>
        </div>
      </div>

      {banner && (
        <p
          role="status"
          className={`rounded-tile border px-4 py-3 text-sm ${banner.kind === "demo" ? "border-beta bg-beta-soft text-beta" : "border-line bg-surface-2 text-ink-2"}`}
        >
          {banner.kind === "demo"
            ? banner.reason === "kill_switch"
              ? dict.split.demoKill
              : dict.split.demoDaily
            : (banner.window === "day" ? dict.split.limitDay : dict.split.limitHour)
                .replace("{n}", String(banner.window === "day" ? usage?.perVisitor.day ?? 30 : usage?.perVisitor.hour ?? 10))
                .replace("{m}", String(banner.minutes))}
        </p>
      )}

      <ProviderStatus health={health} attempts={attempts} outage={outage} onOutageChange={setOutage} />

      <div className="grid gap-4 md:grid-cols-2">
        <System1Panel state={s1} questions={scenario.questions} />
        <System2Panel state={s2} questions={scenario.questions} />
      </div>
    </div>
  );
}
