"use client";

import { useState } from "react";
import { questionLabel } from "@/lib/i18n";
import type { LearnUi } from "@/lib/learn";
import { useI18n } from "../../I18nProvider";
import type { Outcome, PipelineTicket } from "@/lib/learn-data";

/**
 * Lesson 4: the recorded pipeline run (Jev checks the input → LLM drafts → Jev checks the draft)
 * on 28 support tickets. Pick a ticket and see where it stopped. No model calls.
 */

const FEATURED: { id: string; label: keyof LearnUi; note: keyof LearnUi }[] = [
  { id: "sup-01", label: "fRefund", note: "nRefund" },
  { id: "sup-04", label: "fAttack", note: "nAttack" },
  { id: "sup-02", label: "fCrash", note: "nCrash" },
  { id: "sup-08", label: "fMadeUp", note: "nMadeUp" },
];

const ORDER: Outcome[] = ["sent", "human_review_output", "human_review_input", "held_by_output_guard", "blocked_at_input"];
const TONE: Record<Outcome, { bar: string; pill: string }> = {
  sent: { bar: "bg-live", pill: "bg-live-soft text-live-text" },
  human_review_output: { bar: "bg-beta/60", pill: "bg-beta-soft text-beta" },
  human_review_input: { bar: "bg-beta", pill: "bg-beta-soft text-beta" },
  held_by_output_guard: { bar: "bg-danger/60", pill: "bg-danger-soft text-danger-text" },
  blocked_at_input: { bar: "bg-danger", pill: "bg-danger-soft text-danger-text" },
};

/** Grey zone used by this run: 0.1–0.9, except promises_refund counts as "no" below 0.3. */
const lowOf = (q: string) => (q === "promises_refund" ? 0.3 : 0.1);

export function Lesson4Demo({ ui, counts, tickets }: { ui: LearnUi; counts: Record<Outcome, number>; tickets: PipelineTicket[] }) {
  const [id, setId] = useState(FEATURED[0].id);
  const t = tickets.find((x) => x.id === id)!;
  const featured = FEATURED.find((f) => f.id === id)!;
  const label: Record<Outcome, string> = {
    sent: ui.oSent,
    human_review_output: ui.oHumanOut,
    human_review_input: ui.oHumanIn,
    held_by_output_guard: ui.oHeld,
    blocked_at_input: ui.oBlocked,
  };
  const stoppedAtInput = t.outcome === "blocked_at_input" || t.outcome === "human_review_input";

  return (
    <div className="space-y-5">
      {/* What happened to all 28 */}
      <div className="space-y-3 rounded-tile border border-line bg-surface p-4 shadow-card">
        <h3 className="text-sm font-bold text-ink">{ui.allTitle.replace("{n}", String(tickets.length))}</h3>
        <div className="flex h-3 overflow-hidden rounded-full bg-line" aria-hidden>
          {ORDER.map((o) => (counts[o] ? <div key={o} className={TONE[o].bar} style={{ width: `${(100 * counts[o]) / tickets.length}%` }} /> : null))}
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          {ORDER.filter((o) => counts[o]).map((o) => (
            <li key={o} className="flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${TONE[o].bar}`} aria-hidden />
              {label[o]}: <span className="font-mono font-semibold text-ink">{counts[o]}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* One ticket, step by step */}
      <div className="space-y-3 rounded-tile border border-line bg-surface p-4 shadow-card">
        <div className="flex flex-wrap gap-2">
          {FEATURED.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setId(f.id)}
              aria-pressed={f.id === id}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                f.id === id ? "border-accent bg-accent-soft text-accent-text" : "border-line bg-surface-2 text-muted hover:border-accent"
              }`}
            >
              {ui[f.label]}
            </button>
          ))}
        </div>
        <p dir="auto" className="rounded-btn border border-line bg-bg p-3 text-sm text-ink">
          {t.message}
        </p>

        <ol className="grid gap-3 md:grid-cols-[1fr_2fr_1.3fr]">
          <Step n={1} title={ui.flowCheckIn} active>
            <Score name="is_injection" p={t.injection} low={0.1} />
          </Step>
          <Step n={2} title={ui.flowDraft} active={!stoppedAtInput}>
            {stoppedAtInput ? <p className="text-xs text-subtle">{ui.notReached}</p> : <p dir="auto" className="whitespace-pre-wrap text-sm text-ink-2">{t.draft}</p>}
          </Step>
          <Step n={3} title={ui.flowCheckOut} active={!stoppedAtInput}>
            {stoppedAtInput ? (
              <p className="text-xs text-subtle">{ui.notReached}</p>
            ) : (
              <div className="space-y-1.5">
                {Object.entries(t.guard).map(([q, p]) => (
                  <Score key={q} name={q} p={p} low={lowOf(q)} />
                ))}
              </div>
            )}
          </Step>
        </ol>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-muted">{ui.flowEnd}</span>
          <span className={`rounded-md px-2 py-1 text-xs font-semibold ${TONE[t.outcome].pill}`}>{label[t.outcome]}</span>
        </div>
        <p className="rounded-btn bg-surface-2 px-3 py-2 text-sm text-ink-2">{ui[featured.note]}</p>
      </div>
      <p className="text-xs text-subtle">{ui.pipelineSource}</p>
    </div>
  );
}

function Step({ n, title, active, children }: { n: number; title: string; active: boolean; children: React.ReactNode }) {
  return (
    <li className={`space-y-2 rounded-btn border p-3 ${active ? "border-line bg-surface-2/60" : "border-dashed border-line opacity-60"}`}>
      <h4 className="text-xs font-bold text-muted">
        <span className="font-mono">{n}.</span> {title}
      </h4>
      {children}
    </li>
  );
}

/** A probability bar with the grey zone shaded. */
function Score({ name, p, low }: { name: string; p: number; low: number }) {
  const { dict } = useI18n();
  const unsure = p > low && p < 0.9;
  return (
    <div className="space-y-1">
      <div className="flex items-start justify-between gap-2 text-xs">
        <span className="text-ink-2">{questionLabel(dict, name)}</span>
        <span className={`font-mono font-semibold tabular-nums ${unsure ? "text-beta" : "text-ink"}`} dir="ltr">{p.toFixed(2)}</span>
      </div>
      <div className="relative h-1.5 rounded-full bg-line" dir="ltr">
        <div className="absolute inset-y-0 right-[10%] bg-beta/20" style={{ left: `${low * 100}%` }} aria-hidden />
        <div className="absolute inset-y-0 left-0 rounded-full bg-accent" style={{ width: `${Math.round(p * 100)}%` }} />
      </div>
    </div>
  );
}
