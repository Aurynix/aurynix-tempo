"use client";

import { useState } from "react";
import type { LearnUi } from "@/lib/learn";
import { useI18n } from "../../I18nProvider";

/**
 * Lesson 9: a cost-per-decision calculator from recorded runs, and a simulation of the site's
 * fallback chains (same order, same timeouts as lib/providers/router.ts). No network calls.
 */

export type CostStats = { n: number; s1: { costUsd: number; latencyMs: number }; s2: { costUsd: number; latencyMs: number } };

export function Lesson9Demo({ ui, stats }: { ui: LearnUi; stats: CostStats }) {
  return (
    <div className="space-y-6">
      <Calculator ui={ui} stats={stats} />
      <Chains ui={ui} stats={stats} />
    </div>
  );
}

// ── Calculator ───────────────────────────────────────────────

/** 10^x rounded to two significant digits: 100, 150, 1,000, 12,000 … */
const niceVolume = (x: number) => Number((10 ** x).toPrecision(2));

function Calculator({ ui, stats }: { ui: LearnUi; stats: CostStats }) {
  const { lang } = useI18n();
  const [x, setX] = useState(4); // 10,000 a day
  const perDay = niceVolume(x);
  const num = new Intl.NumberFormat(lang === "ar" ? "ar-u-nu-latn" : "en");
  const usd = (v: number) =>
    new Intl.NumberFormat(lang === "ar" ? "ar-u-nu-latn" : "en", {
      style: "currency",
      currency: "USD",
      maximumSignificantDigits: 3,
    }).format(v);

  const setups = [
    { label: ui.calcJev, cost: stats.s1.costUsd, ms: stats.s1.latencyMs, accent: "text-accent-text" },
    { label: ui.calcLlm, cost: stats.s2.costUsd, ms: stats.s2.latencyMs, accent: "text-ink" },
    { label: ui.calcBoth, cost: stats.s1.costUsd + stats.s2.costUsd, ms: stats.s1.latencyMs + stats.s2.latencyMs, accent: "text-ink" },
  ];

  return (
    <div className="space-y-4 rounded-tile border border-line bg-surface p-5 shadow-card">
      <h3 className="text-sm font-bold text-ink">{ui.calcTitle}</h3>
      <label className="block space-y-2">
        <span className="flex items-baseline justify-between text-xs text-muted">
          {ui.calcPerDay}
          <span className="font-mono text-lg font-bold text-ink" dir="ltr">
            {num.format(perDay)}
          </span>
        </span>
        <input
          type="range"
          min={2}
          max={6}
          step={0.05}
          value={x}
          onChange={(e) => setX(Number(e.target.value))}
          className="w-full accent-[var(--accent)]"
          aria-valuetext={num.format(perDay)}
        />
        <span className="flex justify-between font-mono text-[11px] text-subtle" dir="ltr">
          <span>100</span>
          <span>1,000,000</span>
        </span>
      </label>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-start text-xs text-subtle">
              <th className="py-2 text-start font-medium">{ui.calcSetup}</th>
              <th className="py-2 text-end font-medium">{ui.calcPerDecision}</th>
              <th className="py-2 text-end font-medium">{ui.calcDay}</th>
              <th className="py-2 text-end font-medium">{ui.calcMonth}</th>
              <th className="py-2 text-end font-medium">{ui.calcWait}</th>
            </tr>
          </thead>
          <tbody className="font-mono tabular-nums">
            {setups.map((s) => (
              <tr key={s.label} className="border-b border-line/60 last:border-0">
                <td className={`py-2 font-sans font-semibold ${s.accent}`}>{s.label}</td>
                <td className="py-2 text-end text-muted" dir="ltr">{usd(s.cost)}</td>
                <td className="py-2 text-end text-ink-2" dir="ltr">{usd(s.cost * perDay)}</td>
                <td className="py-2 text-end font-bold text-ink" dir="ltr">{usd(s.cost * perDay * 30)}</td>
                <td className="py-2 text-end text-muted" dir="ltr">{(s.ms / 1000).toFixed(2)} s</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-subtle">{ui.calcSource.replace("{n}", String(stats.n))}</p>
    </div>
  );
}

// ── Fallback chains ──────────────────────────────────────────

type State = "up" | "fail" | "hang" | "off";
type Prov = { name: string; latencyMs: number; estimate?: boolean; local?: boolean; initial: State };
type Chain = { label: string; timeoutS: number; providers: Prov[] };

const FAIL_FAST_MS = 200;
const CYCLE: State[] = ["up", "fail", "hang"];

function Chains({ ui, stats }: { ui: LearnUi; stats: CostStats }) {
  // Same order and timeouts as production (DECISION_PROVIDERS / LLM_PROVIDERS, S1 10 s, S2 15 s).
  const chains: Chain[] = [
    {
      label: "System 1",
      timeoutS: 10,
      providers: [
        { name: "vercel-gateway", latencyMs: stats.s1.latencyMs, initial: "up" },
        { name: "openrouter", latencyMs: 0, initial: "off" },
        { name: "typesafe", latencyMs: 0, initial: "off" },
        { name: "simulator", latencyMs: 5, local: true, initial: "up" },
      ],
    },
    {
      label: "System 2",
      timeoutS: 15,
      providers: [
        { name: "vercel-gateway", latencyMs: stats.s2.latencyMs, initial: "up" },
        { name: "gemini", latencyMs: 1000, estimate: true, initial: "up" },
        // OpenRouter's free router: p50 4.9 s in our 12-message smoke test.
        { name: "openrouter", latencyMs: 4900, initial: "up" },
      ],
    },
  ];
  const [later, setLater] = useState(false);

  return (
    <div className="space-y-4 rounded-tile border border-line bg-surface p-5 shadow-card">
      <div>
        <h3 className="text-sm font-bold text-ink">{ui.chainTitle}</h3>
        <p className="text-xs text-subtle">{ui.chainIntro}</p>
      </div>
      {chains.map((c) => (
        <ChainRow key={c.label} chain={c} later={later} ui={ui} />
      ))}
      <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-2">
        <input type="checkbox" checked={later} onChange={(e) => setLater(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
        {ui.later}
      </label>
    </div>
  );
}

function ChainRow({ chain, later, ui }: { chain: Chain; later: boolean; ui: LearnUi }) {
  const [states, setStates] = useState<State[]>(chain.providers.map((p) => p.initial));
  const label: Record<State, string> = { up: ui.stUp, fail: ui.stFail, hang: ui.stHang, off: ui.stOff };

  // Mirrors route(): configured providers in order; in "a minute later" mode the ones that failed
  // have an open circuit and are skipped, unless every circuit is open (then all are tried).
  const ready = chain.providers.map((p, i) => ({ p, s: states[i] })).filter((x) => x.s !== "off");
  const open = (s: State) => later && (s === "fail" || s === "hang");
  const allOpen = ready.every((x) => open(x.s));
  let ms = 0;
  let served: Prov | null = null;
  const notes: Record<string, string> = {};
  for (const { p, s } of ready) {
    if (open(s) && !allOpen) {
      notes[p.name] = ui.skipped;
      continue;
    }
    if (s === "up") {
      ms += p.latencyMs;
      served = p;
      break;
    }
    if (s === "fail") {
      ms += FAIL_FAST_MS;
      notes[p.name] = ui.failed;
    } else {
      ms += chain.timeoutS * 1000;
      notes[p.name] = ui.timedOut.replace("{s}", String(chain.timeoutS));
    }
  }
  const slow = ms > 3000;

  return (
    <div className="space-y-2 rounded-btn border border-line bg-surface-2/50 p-3">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
        <span className="w-20 shrink-0 text-xs font-semibold text-muted">{chain.label}</span>
        {chain.providers.map((p, i) => {
          const s = states[i];
          const isServing = served?.name === p.name;
          const clickable = s !== "off" && !p.local;
          const dot = s === "off" ? "bg-line-strong" : s === "up" ? "bg-live" : s === "fail" ? "bg-danger" : "bg-beta";
          return (
            <span key={p.name} className="flex items-center gap-2">
              {i > 0 && <span className="inline-block text-subtle rtl:rotate-180" aria-hidden>→</span>}
              <button
                type="button"
                disabled={!clickable}
                onClick={() => setStates((prev) => prev.map((x, j) => (j === i ? CYCLE[(CYCLE.indexOf(x) + 1) % CYCLE.length] : x)))}
                className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition ${
                  s === "off" ? "border-dashed border-line text-subtle" : "border-line bg-bg text-ink-2"
                } ${isServing ? "border-live" : ""} ${clickable ? "hover:border-accent" : "cursor-default"}`}
              >
                <span className={`h-2 w-2 rounded-full ${dot}`} aria-hidden />
                <span dir="ltr" className="font-mono">{p.name}</span>
                <span className="text-subtle">
                  · {label[s]}
                  {p.estimate && s === "up" ? ` (${ui.estimate})` : ""}
                </span>
              </button>
            </span>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {served ? (
          <>
            <span className="font-semibold text-live-text">
              {ui.servedBy.replace("{p}", "")}
              <span dir="ltr" className="font-mono">{served.name}</span>
            </span>
            <span className={slow ? "font-semibold text-danger-text" : "text-muted"}>{ui.waited.replace("{s}", (ms / 1000).toFixed(1))}</span>
            {served.local && <span className="text-beta">{ui.simulatedNote}</span>}
          </>
        ) : (
          <span className="font-semibold text-danger-text">
            {ui.allDown} {ui.waited.replace("{s}", (ms / 1000).toFixed(1))}
          </span>
        )}
        {Object.entries(notes).map(([name, note]) => (
          <span key={name} className="text-subtle">
            <span dir="ltr" className="font-mono">{name}</span>: {note}
          </span>
        ))}
      </div>
    </div>
  );
}
