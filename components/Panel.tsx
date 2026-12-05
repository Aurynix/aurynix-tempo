"use client";

import { LatencyBadge } from "./LatencyBadge";

export type PanelState<T> =
  | { status: "idle" }
  | { status: "running"; startedAt: number }
  | { status: "done"; result: T }
  | { status: "error"; error: string };

export function formatCost(usd: number | null | undefined): string {
  if (usd === null || usd === undefined) return "cost: n/a";
  if (usd === 0) return "$0";
  return usd < 0.01 ? `$${usd.toFixed(6)}` : `$${usd.toFixed(4)}`;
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
  const running = state.status === "running";
  return (
    <section className="flex min-h-[420px] flex-col rounded-xl border border-zinc-800 bg-zinc-950/70">
      <header className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
        <div>
          <h2 className={`text-sm font-semibold ${accent}`}>{title}</h2>
          <p className="text-xs text-zinc-500">{subtitle}</p>
        </div>
        <LatencyBadge
          running={running}
          startedAt={running ? state.startedAt : null}
          latencyMs={state.status === "done" ? state.result.latencyMs : null}
        />
      </header>

      <div className="flex-1 space-y-2 p-4">
        {state.status === "idle" && <p className="text-sm text-zinc-500">Waiting for a message…</p>}
        {running && (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-lg bg-zinc-900" />
            ))}
          </div>
        )}
        {state.status === "error" && (
          <p className="rounded-lg border border-red-900/60 bg-red-950/40 p-3 text-sm text-red-300">{state.error}</p>
        )}
        {state.status === "done" && children}
      </div>

      {state.status === "done" && stats && (
        <footer className="flex flex-wrap gap-x-4 gap-y-1 border-t border-zinc-800 px-4 py-2 font-mono text-xs text-zinc-400">
          {stats}
        </footer>
      )}
    </section>
  );
}
