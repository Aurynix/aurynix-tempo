"use client";

import { useState } from "react";
import type { LearnUi } from "@/lib/learn";
import { useI18n } from "../../I18nProvider";

/** Cost per decision for three setups, from the median of the recorded runs. No network calls. */

export type CostStats = { n: number; s1: { costUsd: number; latencyMs: number }; s2: { costUsd: number; latencyMs: number } };

/** 10^x rounded to two significant digits: 100, 150, 1,000, 12,000 … */
const niceVolume = (x: number) => Number((10 ** x).toPrecision(2));

export function CostCalculator({ ui, stats }: { ui: LearnUi; stats: CostStats }) {
  const { lang } = useI18n();
  const [x, setX] = useState(4); // 10,000 a day
  const perDay = niceVolume(x);
  const num = new Intl.NumberFormat(lang === "ar" ? "ar-u-nu-latn" : "en");
  // Always "$1.23": the Arabic locale writes "US$", which reads badly inside right-to-left text.
  const usd = (v: number) => new Intl.NumberFormat("en", { style: "currency", currency: "USD", maximumSignificantDigits: 3 }).format(v);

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
          // Low volumes on the left in both languages, matching the 100 … 1,000,000 labels below.
          dir="ltr"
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
                {/* Cells follow the page direction so they line up with the headers; only the numbers are LTR. */}
                <td className="py-2 text-end text-muted"><span dir="ltr">{usd(s.cost)}</span></td>
                <td className="py-2 text-end text-ink-2"><span dir="ltr">{usd(s.cost * perDay)}</span></td>
                <td className="py-2 text-end font-bold text-ink"><span dir="ltr">{usd(s.cost * perDay * 30)}</span></td>
                <td className="py-2 text-end text-muted">
                  <span dir="ltr">{(s.ms / 1000).toFixed(2)}</span> <span className="font-sans">{ui.calcSeconds}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-subtle">{ui.calcSource.replace("{n}", String(stats.n))}</p>
    </div>
  );
}
