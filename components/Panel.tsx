"use client";

import type { Source } from "@/lib/schemas";
import { useI18n } from "./I18nProvider";
import { LatencyBadge } from "./LatencyBadge";

export type PanelState<T> =
  | { status: "idle" }
  | { status: "running"; startedAt: number }
  /** Waiting for the human check; the run restarts by itself when it passes. */
  | { status: "verifying" }
  | { status: "done"; result: T }
  | { status: "error"; error: string };

export function formatCost(usd: number | null | undefined, na = "cost: n/a", free = "$0 (free)"): string {
  if (usd === null || usd === undefined) return na;
  if (usd === 0) return free;
  return usd < 0.01 ? `$${usd.toFixed(6)}` : `$${usd.toFixed(4)}`;
}

/** Footer label for answers that cost nothing because they weren't a live call. */
export function SourceTag({ source }: { source?: Source }) {
  const { dict } = useI18n();
  if (source !== "cached" && source !== "recorded") return null;
  return (
    <span className="rounded bg-surface-2 px-1.5 text-ink-2" title={dict.panel.replayed}>
      {source === "cached" ? dict.panel.sourceCached : dict.panel.sourceRecorded}
    </span>
  );
}

/** Shown above the answers when they were recorded for another (sample) message. */
export function RecordedFor({ message }: { message?: string }) {
  const { dict } = useI18n();
  if (!message) return null;
  return (
    <div className="rounded-btn border border-line bg-surface-2 px-3 py-2 text-xs text-muted">
      <span className="font-semibold">{dict.panel.recordedFor}</span>{" "}
      <span dir="auto" className="text-ink-2">“{message}”</span>
    </div>
  );
}

/** Shared frame for both panels: title, live timer, status/error, footer stats. */
export function Panel<T extends { latencyMs: number }>({
  title,
  subtitle,
  accent,
  state,
  stats,
  children,
}: {
  title: string;
  subtitle: string;
  accent: string;
  state: PanelState<T>;
  stats?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const { dict } = useI18n();
  const running = state.status === "running";
  return (
    <section className="flex min-h-[420px] flex-col rounded-tile border border-line bg-surface shadow-card">
      <header className="flex items-center justify-between border-b border-line px-5 py-4">
        <div>
          <h2 className={`text-sm font-bold tracking-brand ${accent}`}>{title}</h2>
          <p className="text-xs text-subtle">{subtitle}</p>
        </div>
        <LatencyBadge
          running={running}
          startedAt={running ? state.startedAt : null}
          latencyMs={state.status === "done" ? state.result.latencyMs : null}
        />
      </header>

      <div className="flex-1 space-y-2 p-5">
        {state.status === "idle" && <p className="text-sm text-subtle">{dict.panel.waiting}</p>}
        {running && (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-btn bg-surface-2" />
            ))}
          </div>
        )}
        {state.status === "verifying" && (
          <p role="status" className="flex items-center gap-2 rounded-btn bg-surface-2 p-3 text-sm text-muted">
            <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-accent" aria-hidden />
            {dict.panel.verifying}
          </p>
        )}
        {state.status === "error" && (
          <p role="alert" className="rounded-btn bg-danger-soft p-3 text-sm text-danger-text">{state.error}</p>
        )}
        {state.status === "done" && children}
      </div>

      {state.status === "done" && stats && (
        <footer className="flex flex-wrap gap-x-4 gap-y-1 border-t border-line px-5 py-3 font-mono text-xs text-subtle">
          {stats}
        </footer>
      )}
    </section>
  );
}
