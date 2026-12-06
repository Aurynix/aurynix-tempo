"use client";

import type { Attempt, HealthReport, ProviderHealth } from "@/lib/schemas";
import { useI18n } from "./I18nProvider";

type Tone = "live" | "danger" | "beta" | "idle";

const DOT: Record<Tone, string> = {
  live: "bg-live",
  danger: "bg-danger",
  beta: "bg-beta",
  idle: "bg-line-strong",
};

/** Provider chain per system: health from /api/health, overlaid with the last run's attempts. */
export function ProviderStatus({
  health,
  attempts,
  outage,
  onOutageChange,
}: {
  health: HealthReport | null;
  attempts: { 1?: Attempt[]; 2?: Attempt[] };
  outage: boolean;
  onOutageChange: (v: boolean) => void;
}) {
  const { dict } = useI18n();
  const t = dict.providers;
  if (!health) return null;

  const canFailover = [health.system1, health.system2].some((list) => list.filter((p) => p.configured).length > 1);

  function status(p: ProviderHealth, last: Attempt[] | undefined): { tone: Tone; label: string } {
    const a = last?.find((x) => x.provider === p.provider);
    if (!p.configured) return { tone: "idle", label: t.notConfigured };
    if (a?.ok) return { tone: "live", label: t.serving };
    if (a?.simulated) return { tone: "danger", label: t.simulatedDown };
    if (a?.skipped) return { tone: "beta", label: t.skipped };
    if (a) return { tone: "danger", label: t.down };
    return p.status === "down" ? { tone: "danger", label: t.down } : { tone: "live", label: t.up };
  }

  const row = (label: string, list: ProviderHealth[], last: Attempt[] | undefined) => (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
      <span className="w-20 shrink-0 text-xs font-semibold text-muted">{label}</span>
      {list.map((p, i) => {
        const s = status(p, last);
        const err = last?.find((x) => x.provider === p.provider && !x.ok)?.error ?? (p.status === "down" ? p.lastError : null);
        return (
          <span key={p.provider} className="flex items-center gap-2">
            {i > 0 && <span className="inline-block text-subtle rtl:rotate-180" aria-hidden>→</span>}
            <span
              title={err ?? p.model ?? undefined}
              className={`flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs ${
                p.configured ? "border-line bg-bg text-ink-2" : "border-dashed border-line text-subtle"
              } ${s.label === t.serving ? "border-live" : ""}`}
            >
              <span className={`h-2 w-2 rounded-full ${DOT[s.tone]}`} aria-hidden />
              <span dir="ltr" className="font-mono">{p.provider}</span>
              <span className="text-subtle">· {s.label}</span>
            </span>
          </span>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-3 rounded-tile border border-line bg-surface p-4 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-ink">{t.title}</h2>
          <p className="text-xs text-subtle">{t.intro}</p>
        </div>
        <label
          className={`flex items-center gap-2 text-xs ${canFailover ? "cursor-pointer text-ink-2" : "cursor-not-allowed text-subtle"}`}
          title={canFailover ? t.outageHint : t.outageUnavailable}
        >
          <input
            type="checkbox"
            checked={outage}
            disabled={!canFailover}
            onChange={(e) => onOutageChange(e.target.checked)}
            className="h-4 w-4 accent-[var(--accent)]"
          />
          {t.outage}
        </label>
      </div>
      {row(t.s1, health.system1, attempts[1])}
      {row(t.s2, health.system2, attempts[2])}
      {!canFailover && <p className="text-xs text-subtle">{t.outageUnavailable}</p>}
    </div>
  );
}
