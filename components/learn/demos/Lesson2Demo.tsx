"use client";

import { useState } from "react";
import type { LearnUi } from "@/lib/learn";
import type { CalBin, GreyStep } from "@/lib/learn-data";

/**
 * Lesson 2: is Jev's probability honest (calibration), and what a grey zone buys you.
 * Computed from the recorded eval run on the labelled set. No model calls.
 */
export function Lesson2Demo({
  ui,
  calibration,
  grey,
  source,
}: {
  ui: LearnUi;
  calibration: CalBin[];
  grey: GreyStep[];
  source: string;
}) {
  const [i, setI] = useState(3); // 0.1–0.9, the site's default
  const g = grey[i];
  const pct = (a: number, b: number) => `${Math.round((100 * a) / b)}%`;
  const none = g.low === g.high;

  return (
    <div className="space-y-5">
      {/* Calibration */}
      <div className="space-y-3 rounded-tile border border-line bg-surface p-4 shadow-card">
        <h3 className="text-sm font-bold text-ink">{ui.calTitle}</h3>
        <div className="space-y-2">
          {calibration.map((b) => (
            <div key={b.from} className="grid grid-cols-[6.5rem_1fr_7rem] items-center gap-3 text-xs">
              <span className="font-mono text-ink-2" dir="ltr">
                {b.from.toFixed(1)}–{b.to.toFixed(1)}
              </span>
              <div className="relative h-3 rounded-full bg-line" dir="ltr">
                <div className="absolute inset-y-0 left-0 rounded-full bg-accent" style={{ width: pct(b.yes, b.n) }} />
                {/* What Jev claimed: the middle of the range. */}
                <div className="absolute -inset-y-1 w-0.5 bg-ink" style={{ left: `${((b.from + b.to) / 2) * 100}%` }} aria-hidden />
              </div>
              <span className="text-muted">
                <span className="font-mono font-semibold text-ink">{pct(b.yes, b.n)}</span> {ui.calOf.replace("{n}", String(b.n))}
              </span>
            </div>
          ))}
        </div>
        <p className="text-xs text-subtle">{ui.calLegend}</p>
      </div>

      {/* Grey zone */}
      <div className="space-y-4 rounded-tile border border-line bg-surface p-4 shadow-card">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-sm font-bold text-ink">{ui.greyTitle}</h3>
          <span className="font-mono text-sm font-semibold text-accent-text" dir="ltr">
            {none ? ui.greyNone : `${g.low} – ${g.high}`}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={grey.length - 1}
          step={1}
          value={i}
          onChange={(e) => setI(Number(e.target.value))}
          aria-label={ui.greyTitle}
          className="w-full accent-accent"
          dir="ltr"
        />
        <div className="relative h-6 rounded-btn bg-bg ring-1 ring-line" dir="ltr" aria-hidden>
          <div className="absolute inset-y-0 left-0 flex items-center ps-2 text-[11px] text-muted" style={{ width: `${g.low * 100}%` }}>
            {g.low >= 0.1 && ui.no}
          </div>
          {!none && <div className="absolute inset-y-0 bg-beta/25" style={{ left: `${g.low * 100}%`, right: `${(1 - g.high) * 100}%` }} />}
          <div className="absolute inset-y-0 right-0 flex items-center justify-end pe-2 text-[11px] text-muted" style={{ width: `${(1 - g.high) * 100}%` }}>
            {g.high <= 0.9 && ui.yes}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3 text-center">
          <Stat value={pct(g.auto, g.total)} label={ui.statAuto} />
          <Stat value={pct(g.autoRight, g.auto)} label={ui.statRight} strong={g.autoRight === g.auto} />
          <Stat value={String(g.total - g.auto)} label={ui.statPerson} />
        </div>
      </div>
      <p className="text-xs text-subtle">{source}</p>
    </div>
  );
}

function Stat({ value, label, strong }: { value: string; label: string; strong?: boolean }) {
  return (
    <div className="rounded-btn bg-surface-2 px-2 py-3">
      <div className={`font-mono text-2xl font-bold ${strong ? "text-live-text" : "text-ink"}`} dir="ltr">
        {value}
      </div>
      <div className="text-xs text-muted">{label}</div>
    </div>
  );
}
