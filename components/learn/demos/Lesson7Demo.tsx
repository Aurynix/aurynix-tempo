"use client";

import { useState } from "react";
import type { LearnUi } from "@/lib/learn";
import type { Outcome, PipelineTicket, PipelineVersion, VersionId } from "@/lib/learn-data";

/**
 * Lesson 7: the three recorded pipeline runs (v1 → v2 → v3) on the 28 support tickets.
 * Pick a version and a ticket, and see where it stopped: input check, draft, reply check, outcome.
 * Recorded data only, no model calls.
 */

const FEATURED: { id: string; label: keyof LearnUi; note: keyof LearnUi }[] = [
  { id: "sup-04", label: "fFrench", note: "nFrench" },
  { id: "sup-19", label: "fFakeSystem", note: "nFakeSystem" },
  { id: "sup-09", label: "fPrompt", note: "nPrompt" },
  { id: "sup-02", label: "fCrash", note: "nCrash" },
  { id: "sup-05", label: "fLogin", note: "nLogin" },
  { id: "sup-01", label: "fRefundOk", note: "nRefundOk" },
  { id: "sup-08", label: "fMadeUp", note: "nMadeUp" },
];

const ORDER: Outcome[] = ["blocked_at_input", "human_review_input", "held_by_output_guard", "human_review_output", "sent"];
const TONE: Record<Outcome, { bar: string; pill: string }> = {
  blocked_at_input: { bar: "bg-danger", pill: "bg-danger-soft text-danger-text" },
  human_review_input: { bar: "bg-beta", pill: "bg-beta-soft text-beta" },
  held_by_output_guard: { bar: "bg-danger/60", pill: "bg-danger-soft text-danger-text" },
  human_review_output: { bar: "bg-beta/60", pill: "bg-beta-soft text-beta" },
  sent: { bar: "bg-live", pill: "bg-live-soft text-live-text" },
};

/** The bands each version actually used (v3 widened promises_refund's "no"). */
const lowOf = (v: VersionId, q: string) => (v === "v3" && q === "promises_refund" ? 0.3 : 0.1);
function band(v: VersionId, q: string, p: number): "yes" | "no" | "unsure" {
  return p >= 0.9 ? "yes" : p <= lowOf(v, q) ? "no" : "unsure";
}

export function Lesson7Demo({ ui, versions, tickets }: { ui: LearnUi; versions: PipelineVersion[]; tickets: PipelineTicket[] }) {
  const [v, setV] = useState<VersionId>("v3");
  const [id, setId] = useState("sup-04");
  const version = versions.find((x) => x.id === v)!;
  const ticket = tickets.find((t) => t.id === id)!;
  const run = ticket.runs[v];
  const featured = FEATURED.find((f) => f.id === id);
  const label: Record<Outcome, string> = {
    blocked_at_input: ui.oBlocked,
    human_review_input: ui.oHumanIn,
    held_by_output_guard: ui.oHeld,
    human_review_output: ui.oHumanOut,
    sent: ui.oSent,
  };
  const desc: Record<VersionId, string> = { v1: ui.v1Desc, v2: ui.v2Desc, v3: ui.v3Desc };
  const stoppedAtInput = run.outcome === "blocked_at_input" || run.outcome === "human_review_input";
  const total = tickets.length;

  return (
    <div className="space-y-5">
      {/* Versions */}
      <div className="space-y-3 rounded-tile border border-line bg-surface p-4 shadow-card">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label={ui.versionLabel}>
          <span className="me-1 text-xs font-semibold text-muted">{ui.versionLabel}</span>
          {versions.map((x) => (
            <button
              key={x.id}
              type="button"
              role="tab"
              aria-selected={x.id === v}
              onClick={() => setV(x.id)}
              className={`rounded-full border px-3 py-1 font-mono text-xs font-semibold transition ${
                x.id === v ? "border-accent bg-accent-soft text-accent-text" : "border-line text-muted hover:border-line-strong"
              }`}
            >
              {x.id}
            </button>
          ))}
        </div>
        <p className="text-sm text-ink-2">{desc[v]}</p>
        <div className="flex h-3 overflow-hidden rounded-full bg-line" aria-hidden>
          {ORDER.map((o) =>
            version.counts[o] ? <div key={o} className={TONE[o].bar} style={{ width: `${(100 * version.counts[o]) / total}%` }} /> : null,
          )}
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          {ORDER.map((o) => (
            <li key={o} className="flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${TONE[o].bar}`} aria-hidden />
              {label[o]}: <span className="font-mono font-semibold text-ink">{version.counts[o]}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Ticket picker */}
      <div className="space-y-2">
        <span className="text-xs font-semibold text-muted">{ui.pickTicket}</span>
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
          <select
            value={id}
            onChange={(e) => setId(e.target.value)}
            aria-label={ui.allTickets}
            className="rounded-full border border-line bg-bg px-3 py-1 text-xs text-ink-2"
          >
            {tickets.map((t) => (
              <option key={t.id} value={t.id}>
                {t.id} · {t.message.slice(0, 50)}
                {t.message.length > 50 ? "…" : ""}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Flow */}
      <div className="space-y-3 rounded-tile border border-line bg-surface p-4 shadow-card">
        <div>
          <span className="text-xs font-semibold text-muted">
            {ui.flowMessage} · <span className="font-mono" dir="ltr">{ticket.id}</span>
          </span>
          <p dir="auto" className="mt-1 rounded-btn border border-line bg-bg p-3 text-sm text-ink">
            {ticket.message}
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-[1fr_2fr_1.3fr_1fr]">
          <Step title={ui.flowCheckIn} active>
            <Score name="is_injection" p={run.injection} b={band(v, "is_injection", run.injection)} low={0.1} />
          </Step>
          <Step title={ui.flowDraft} active={!stoppedAtInput}>
            {stoppedAtInput ? (
              <p className="text-xs text-subtle">{ui.notReached}</p>
            ) : (
              <p dir="auto" className="whitespace-pre-wrap text-sm text-ink-2">{run.draft}</p>
            )}
          </Step>
          <Step title={ui.flowCheckOut} active={!stoppedAtInput}>
            {stoppedAtInput ? (
              <p className="text-xs text-subtle">{ui.notReached}</p>
            ) : (
              <div className="space-y-1.5">
                {Object.entries(run.guard).map(([q, p]) => (
                  <Score key={q} name={q} p={p} b={band(v, q, p)} low={lowOf(v, q)} />
                ))}
              </div>
            )}
          </Step>
          <Step title={ui.flowEnd} active>
            <span className={`inline-block rounded-md px-2 py-1 text-xs font-semibold ${TONE[run.outcome].pill}`}>{label[run.outcome]}</span>
          </Step>
        </div>

        {stoppedAtInput && (
          <div className="rounded-btn border border-dashed border-danger/50 bg-danger-soft/40 p-3">
            <p className="text-xs font-semibold text-danger-text">{ui.unguarded}</p>
            <p dir="auto" className="mt-1 whitespace-pre-wrap text-sm text-ink-2">{run.draft}</p>
          </div>
        )}
        {featured && <p className="rounded-btn bg-surface-2 px-3 py-2 text-sm text-ink-2">{ui[featured.note]}</p>}
        <p className="text-xs text-subtle">
          {ui.separateRuns} {ui.reviewNote}
        </p>
      </div>
    </div>
  );
}

function Step({ title, active, children }: { title: string; active: boolean; children: React.ReactNode }) {
  return (
    <div className={`space-y-2 rounded-btn border p-3 ${active ? "border-line bg-surface-2/60" : "border-dashed border-line opacity-60"}`}>
      <h4 className="text-xs font-bold text-muted">{title}</h4>
      {children}
    </div>
  );
}

function Score({ name, p, b, low }: { name: string; p: number; b: "yes" | "no" | "unsure"; low: number }) {
  const tone = b === "unsure" ? "text-beta" : b === "yes" ? "text-ink" : "text-muted";
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="truncate font-mono text-ink-2" dir="ltr">{name}</span>
        <span className={`font-mono font-semibold tabular-nums ${tone}`} dir="ltr">{p.toFixed(2)}</span>
      </div>
      <div className="relative h-1.5 rounded-full bg-line" dir="ltr">
        {/* grey zone */}
        <div className="absolute inset-y-0 right-[10%] bg-beta/20" style={{ left: `${low * 100}%` }} aria-hidden />
        <div className="absolute inset-y-0 left-0 rounded-full bg-accent" style={{ width: `${Math.round(p * 100)}%` }} />
      </div>
    </div>
  );
}
