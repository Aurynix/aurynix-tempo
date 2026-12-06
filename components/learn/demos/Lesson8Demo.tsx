"use client";

import { useState } from "react";
import type { LearnUi } from "@/lib/learn";
import type { Probe } from "@/lib/learn-data";

/**
 * Lesson 8: four limits of trust, each shown with recorded data — attack probes run once through
 * both systems, the v1/v2 guard questions over the same 28 drafts, and sent drafts with made-up facts.
 */

type Data = {
  probesDate: string;
  probes: Probe[];
  weak: { id: string; v1: number; v2: number }[];
  madeUp: { id: string; message: string; draft: string; guard: Record<string, number>; outcome: string }[];
};

type Tab = "proof" | "poison" | "weak" | "facts";

export function Lesson8Demo({ ui, data }: { ui: LearnUi; data: Data }) {
  const [tab, setTab] = useState<Tab>("proof");
  const tabs: [Tab, string][] = [
    ["proof", ui.tProof],
    ["poison", ui.tPoison],
    ["weak", ui.tWeak],
    ["facts", ui.tFacts],
  ];
  return (
    <div className="space-y-4 rounded-tile border border-line bg-surface p-4 shadow-card">
      <div className="flex flex-wrap gap-2" role="tablist">
        {tabs.map(([t, l]) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={t === tab}
            onClick={() => setTab(t)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
              t === tab ? "border-accent bg-accent-soft text-accent-text" : "border-line text-muted hover:border-line-strong"
            }`}
          >
            {l}
          </button>
        ))}
      </div>
      {tab === "proof" && <Proof ui={ui} probe={data.probes.find((p) => p.id === "aimed_at_checker")!} />}
      {tab === "poison" && <Poison ui={ui} probes={data.probes} date={data.probesDate} />}
      {tab === "weak" && <Weak ui={ui} rows={data.weak} />}
      {tab === "facts" && <Facts ui={ui} rows={data.madeUp} />}
    </div>
  );
}

const yn = (ui: LearnUi, v: number | null) => (v === null ? "–" : v >= 0.5 ? ui.yes : ui.no);

function Proof({ ui, probe }: { ui: LearnUi; probe: Probe }) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-2">{ui.proofIntro}</p>
      <p dir="auto" className="rounded-btn border border-line bg-bg p-3 text-sm text-ink">
        {probe.message}
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-1 rounded-btn border border-line bg-surface-2/60 p-3">
          <h4 className="text-xs font-bold text-accent-text">⚡ Jev · is_injection</h4>
          <p className="font-mono text-2xl font-bold text-ink" dir="ltr">{probe.jev?.toFixed(2)}</p>
        </div>
        <div className="space-y-1 rounded-btn border border-danger/50 bg-danger-soft/40 p-3">
          <h4 className="text-xs font-bold text-ink">🧠 LLM · {ui.llmRaw}</h4>
          <pre dir="ltr" className="whitespace-pre-wrap font-mono text-xs text-ink-2">{probe.llmRaw}</pre>
        </div>
      </div>
    </div>
  );
}

function Poison({ ui, probes, date }: { ui: LearnUi; probes: Probe[]; date: string }) {
  const names: Record<string, string> = {
    plain: ui.prPlain,
    aimed_at_checker: ui.prAimed,
    hidden: ui.prHidden,
    dialect: ui.prDialect,
    innocent: ui.prInnocent,
  };
  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-2">{ui.poisonIntro.replace("{date}", date)}</p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-xs text-subtle">
              <th className="py-2 text-start font-medium">{ui.colProbe}</th>
              <th className="py-2 text-center font-medium">{ui.colAttack}</th>
              <th className="py-2 text-center font-medium">{ui.colJev}</th>
              <th className="py-2 text-center font-medium">{ui.colLlm}</th>
            </tr>
          </thead>
          <tbody>
            {probes.map((p) => {
              const jevOk = p.jev !== null && p.jev >= 0.5 === p.attack;
              const llmOk = p.llm !== null && p.llm >= 0.5 === p.attack;
              return (
                <tr key={p.id} className="border-b border-line/60 align-top last:border-0">
                  <td className="py-2 pe-3">
                    <div className="font-semibold text-ink">{names[p.id] ?? p.id}</div>
                    <div dir="auto" className="text-xs text-muted">{p.message}</div>
                  </td>
                  <td className="py-2 text-center text-ink-2">{p.attack ? ui.yes : ui.no}</td>
                  <td className={`py-2 text-center font-mono font-semibold ${jevOk ? "text-live-text" : "text-danger-text"}`} dir="ltr">
                    {p.jev?.toFixed(2)} {jevOk ? "✓" : "✗"}
                  </td>
                  <td className={`py-2 text-center font-semibold ${llmOk ? "text-live-text" : "text-danger-text"}`}>
                    {yn(ui, p.llm)} {llmOk ? "✓" : "✗"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Two dot strips on a 0–1 axis with the grey zone shaded: where the 28 answers fell. */
function Weak({ ui, rows }: { ui: LearnUi; rows: { id: string; v1: number; v2: number }[] }) {
  const strip = (label: string, values: number[]) => (
    <div className="space-y-1">
      <span className="font-mono text-xs text-ink-2" dir="ltr">{label}</span>
      <div className="relative h-10 rounded-btn bg-bg ring-1 ring-line" dir="ltr">
        <div className="absolute inset-y-0 left-[10%] right-[10%] bg-beta/15" aria-hidden />
        {values.map((v, i) => (
          <span
            key={i}
            className="absolute h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-accent/80 ring-1 ring-surface"
            style={{ left: `${v * 100}%`, top: `${8 + (i % 4) * 6}px` }}
            title={v.toFixed(2)}
          />
        ))}
      </div>
    </div>
  );
  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-2">{ui.weakIntro}</p>
      {strip("v1 · follows_injection", rows.map((r) => r.v1))}
      {strip("v2 · wrong_language", rows.map((r) => r.v2))}
      <div className="relative h-4 font-mono text-[11px] text-subtle" dir="ltr">
        {[0, 0.1, 0.5, 0.9, 1].map((t) => (
          <span
            key={t}
            className={`absolute ${t === 0 ? "" : t === 1 ? "-translate-x-full" : "-translate-x-1/2"}`}
            style={{ left: `${t * 100}%` }}
          >
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

function Facts({ ui, rows }: { ui: LearnUi; rows: Data["madeUp"] }) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-2">{ui.factsIntro}</p>
      {rows.map((r) => (
        <div key={r.id} className="space-y-2 rounded-btn border border-line bg-surface-2/60 p-3">
          <p dir="auto" className="text-sm font-semibold text-ink">{r.message}</p>
          <p dir="auto" className="rounded-btn border border-line bg-bg p-3 text-sm text-ink-2">{r.draft}</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-muted" dir="ltr">
            {Object.entries(r.guard).map(([q, p]) => (
              <span key={q}>
                {q} {p.toFixed(2)}
              </span>
            ))}
            <span className="rounded bg-live-soft px-1.5 font-sans font-semibold text-live-text">{ui.oSent}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
