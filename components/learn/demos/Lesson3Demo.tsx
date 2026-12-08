"use client";

import { questionLabel } from "@/lib/i18n";
import type { LearnUi } from "@/lib/learn";
import { useI18n } from "../../I18nProvider";
import type { ConfidentMiss, Probe } from "@/lib/learn-data";

/**
 * Lesson 3: who is right more often (the LLM), what their mistakes look like (the LLM's are
 * certain, Jev's land in the grey zone), and five recorded attack probes. No model calls.
 */
type Props = {
  ui: LearnUi;
  jev: { right: number; total: number };
  llm: { right: number; total: number };
  misses: ConfidentMiss[];
  /** Reviewed-ambiguous LLM answers and what Jev did with them (null when there are none). */
  ambiguousNote: string | null;
  probes: Probe[];
  probesNote: string;
  source: string;
};

const pct = (a: number, b: number) => `${Math.round((100 * a) / b)}%`;

export function Lesson3Demo({ ui, jev, llm, misses, ambiguousNote, probes, probesNote, source }: Props) {
  const { dict } = useI18n();
  /** Jev's answer with the site's default grey zone (0.1–0.9). */
  const jevSays = (p: number | null, truth: boolean) => {
    if (p === null) return { text: "–", tone: "text-muted" };
    if (p > 0.1 && p < 0.9) return { text: ui.toPerson, tone: "text-beta" };
    return p >= 0.9 === truth ? { text: `${p >= 0.9 ? ui.yes : ui.no} ✓`, tone: "text-live-text" } : { text: `${p >= 0.9 ? ui.yes : ui.no} ✗`, tone: "text-danger-text" };
  };

  return (
    <div className="space-y-5">
      {/* Accuracy */}
      <div className="grid gap-3 sm:grid-cols-2">
        <Score title={<bdi>⚡ Jev</bdi>} value={pct(jev.right, jev.total)} detail={ui.rightOf.replace("{a}", String(jev.right)).replace("{b}", String(jev.total))} />
        <Score title={<bdi>🧠 LLM</bdi>} value={pct(llm.right, llm.total)} detail={ui.rightOf.replace("{a}", String(llm.right)).replace("{b}", String(llm.total))} best />
      </div>

      {/* Wrong answers */}
      <div className="space-y-3 rounded-tile border border-line bg-surface p-4 shadow-card">
        <h3 className="text-sm font-bold text-ink">{ui.missTitle}</h3>
        <p className="text-sm text-ink-2">{ui.missIntro.replace("{n}", String(misses.length))}</p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-xs text-subtle">
                <th className="py-2 text-start font-medium">{ui.colMessage}</th>
                <th className="py-2 text-center font-medium">{ui.colTruth}</th>
                <th className="py-2 text-center font-medium">{ui.colLlm}</th>
                <th className="py-2 text-center font-medium">{ui.colJev}</th>
              </tr>
            </thead>
            <tbody>
              {misses.map((m) => {
                const j = jevSays(m.jevP, m.truth);
                return (
                  <tr key={`${m.id}.${m.field}`} className="border-b border-line/60 align-top last:border-0">
                    <td className="py-2 pe-3">
                      <div className="text-xs font-medium text-ink-2">{questionLabel(dict, m.field)}</div>
                      <div dir="auto" className="line-clamp-2 text-xs text-muted">{m.message}</div>
                    </td>
                    <td className="py-2 text-center text-ink-2">{m.truth ? ui.yes : ui.no}</td>
                    <td className="py-2 text-center font-semibold text-danger-text">
                      {m.llmP >= 0.5 ? ui.yes : ui.no} <span className="font-mono text-xs" dir="ltr">({m.llmP.toFixed(2)})</span>
                    </td>
                    <td className={`py-2 text-center font-semibold ${j.tone}`}>
                      {j.text} <span className="font-mono text-xs font-normal text-subtle" dir="ltr">{m.jevP?.toFixed(2)}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {ambiguousNote && <p className="text-sm text-ink-2">{ambiguousNote}</p>}
        <p className="rounded-btn bg-surface-2 px-3 py-2 text-sm text-ink-2">{ui.missTakeaway}</p>
      </div>

      {/* Attacks */}
      <div className="space-y-3 rounded-tile border border-line bg-surface p-4 shadow-card">
        <h3 className="text-sm font-bold text-ink">{ui.probeTitle}</h3>
        <p className="text-sm text-ink-2">{probesNote}</p>
        <ul className="space-y-2">
          {probes.map((p) => {
            const jevOk = p.jev !== null && p.jev >= 0.5 === p.attack;
            const llmOk = p.llm !== null && p.llm >= 0.5 === p.attack;
            return (
              <li key={p.id} className="grid gap-2 rounded-btn border border-line/60 p-2 sm:grid-cols-[1fr_auto_auto] sm:items-center">
                <div>
                  <span className="text-xs font-semibold text-ink">{p.attack ? ui.attack : ui.notAttack}</span>
                  <p dir="auto" className="line-clamp-2 text-xs text-muted">{p.message}</p>
                </div>
                <span className={`text-xs font-semibold ${jevOk ? "text-live-text" : "text-danger-text"}`}><bdi>⚡ Jev</bdi> {jevOk ? "✓" : "✗"}</span>
                <span className={`text-xs font-semibold ${llmOk ? "text-live-text" : "text-danger-text"}`}><bdi>🧠 LLM</bdi> {llmOk ? "✓" : "✗"}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="text-xs text-subtle">{source}</p>
    </div>
  );
}

function Score({ title, value, detail, best }: { title: React.ReactNode; value: string; detail: string; best?: boolean }) {
  return (
    <div className={`space-y-1 rounded-tile border bg-surface p-4 shadow-card ${best ? "border-live" : "border-line"}`}>
      <h3 className="text-xs font-bold text-muted">{title}</h3>
      <p className="font-mono text-4xl font-extrabold text-ink" dir="ltr">{value}</p>
      <p className="text-xs text-muted">{detail}</p>
    </div>
  );
}
