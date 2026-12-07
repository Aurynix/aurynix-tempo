"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ApiError, Attempt, DemoReason } from "@/lib/schemas";
import type { ScenarioId } from "@/lib/questions";
import type { QuestionSet } from "@/lib/schemas";
import { useI18n } from "../I18nProvider";
import type { PanelState } from "../Panel";
import { Turnstile } from "../Turnstile";

/**
 * Everything a page needs to make live runs safely, shared by the split screen and the lessons:
 * the call itself, demo mode, the per-visitor limit (with a recorded example), the human check,
 * and replaying recorded/cached answers at their original speed.
 */

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";

type CallError = Error & Pick<ApiError, "attempts" | "code" | "retryAfterS" | "window" | "example">;
type Usage = { demo: DemoReason | null; perVisitor: { hour: number; day: number } };
export type Banner = { kind: "demo"; reason: DemoReason } | { kind: "limit"; window: "hour" | "day"; minutes: number } | null;
export type RunBody = { message: string; scenario: ScenarioId; simulateOutage?: boolean; questions?: QuestionSet };
type Runnable = { latencyMs: number; source?: string; attempts: Attempt[] };

async function call<T>(path: string, body: RunBody, signal: AbortSignal): Promise<{ result: T | null; demo?: DemoReason }> {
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

/** Recorded/cached answers arrive instantly: hold them back to their original latency so a race still reads right. */
function replay(result: { latencyMs: number; source?: string }, startedAt: number): Promise<void> {
  if (result.source === "live") return Promise.resolve();
  const wait = Math.max(0, result.latencyMs - (performance.now() - startedAt));
  return new Promise((r) => setTimeout(r, wait));
}

export function useLiveRun() {
  const { dict } = useI18n();
  const [banner, setBanner] = useState<Banner>(null);
  const [usage, setUsage] = useState<Usage | null>(null);
  // The server decides when the human check is needed (live runs only; recorded presets never ask).
  const [needCheck, setNeedCheck] = useState(false);
  const [widgetKey, setWidgetKey] = useState(0);
  // Runs the server turned away for the human check. They restart together once it passes,
  // sharing one start time so the race stays fair.
  type Pending = { retry: (startedAt: number) => Promise<void>; fail: () => void };
  const pending = useRef<Pending[]>([]);

  const onVerified = useCallback(() => {
    setNeedCheck(false);
    const queued = pending.current;
    pending.current = [];
    const startedAt = performance.now();
    queued.forEach((p) => p.retry(startedAt));
  }, []);
  const onFailed = useCallback(() => {
    const queued = pending.current;
    pending.current = [];
    queued.forEach((p) => p.fail());
  }, []);

  const refreshUsage = useCallback(() => {
    fetchUsage().then((u) => {
      if (!u) return;
      setUsage(u);
      if (u.demo) setBanner({ kind: "demo", reason: u.demo });
    });
  }, []);
  useEffect(refreshUsage, [refreshUsage]);

  /** Run one system and feed its panel. Never throws: errors end up in the panel or the banner. */
  const request = useCallback(
    function request<T extends Runnable>(
      system: 1 | 2,
      body: RunBody,
      set: (s: PanelState<T>) => void,
      opts: { signal: AbortSignal; startedAt: number; onAttempts?: (a: Attempt[] | undefined) => void },
    ): Promise<void> {
      setBanner((b) => (b?.kind === "demo" ? b : null));
      return call<T>(`/api/system${system}`, body, opts.signal)
        .then(async ({ result, demo }) => {
          if (demo) setBanner({ kind: "demo", reason: demo });
          if (!result) return set({ status: "error", error: dict.split.demoNoRecording });
          await replay(result, opts.startedAt);
          if (opts.signal.aborted) return;
          set({ status: "done", result });
          opts.onAttempts?.(result.attempts);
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
            // Not an error from the visitor's point of view: wait for the check, then run on our own.
            // The returned promise settles only after the retried run, so callers' follow-ups still run last.
            set({ status: "verifying" });
            if (pending.current.length === 0) setWidgetKey((k) => k + 1);
            setNeedCheck(true);
            return new Promise<void>((resolve) => {
              pending.current.push({
                retry: (startedAt) => {
                  if (opts.signal.aborted) return Promise.resolve(resolve());
                  set({ status: "running", startedAt });
                  return request(system, body, set, { ...opts, startedAt }).then(resolve);
                },
                fail: () => {
                  set({ status: "error", error: dict.split.verifyFailed });
                  resolve();
                },
              });
            });
          }
          set({ status: "error", error: String(e.message ?? e) });
          opts.onAttempts?.(e.attempts);
        });
    },
    [dict],
  );

  return {
    banner,
    usage,
    request,
    refreshUsage,
    /** Render where the human check should appear; it shows itself only when the server asks for it. */
    humanCheck: needCheck && SITE_KEY && banner?.kind !== "demo" ? (
      <div className="flex flex-wrap items-center gap-3">
        <Turnstile key={widgetKey} siteKey={SITE_KEY} onVerified={onVerified} onFailed={onFailed} />
        <span className="text-xs text-subtle">{dict.split.verifyHint}</span>
      </div>
    ) : null,
    /** True while the visitor still has to pass the check before the next live run. */
    blocked: needCheck && !!SITE_KEY && banner?.kind !== "demo",
  };
}

/** Demo-mode or limit notice, translated. */
export function LiveBanner({ banner, usage }: { banner: Banner; usage: Usage | null }) {
  const { dict } = useI18n();
  if (!banner) return null;
  const text =
    banner.kind === "demo"
      ? banner.reason === "kill_switch"
        ? dict.split.demoKill
        : dict.split.demoDaily
      : (banner.window === "day" ? dict.split.limitDay : dict.split.limitHour)
          .replace("{n}", String(banner.window === "day" ? (usage?.perVisitor.day ?? 30) : (usage?.perVisitor.hour ?? 10)))
          .replace("{m}", String(banner.minutes));
  return (
    <p
      role="status"
      className={`rounded-tile border px-4 py-3 text-sm ${
        banner.kind === "demo" ? "border-beta bg-beta-soft text-beta" : "border-line bg-surface-2 text-ink-2"
      }`}
    >
      {text}
    </p>
  );
}
