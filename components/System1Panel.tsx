"use client";

import type { QuestionSet, System1Result } from "@/lib/schemas";
import { AnswerBar } from "./AnswerBar";
import { useI18n } from "./I18nProvider";
import { Panel, RecordedFor, SourceTag, formatCost, type PanelState } from "./Panel";

export function System1Panel({ state, questions }: { state: PanelState<System1Result>; questions: QuestionSet }) {
  const { dict } = useI18n();
  const r = state.status === "done" ? state.result : null;
  return (
    <Panel
      title={dict.panel.s1Title}
      subtitle={dict.panel.s1Subtitle}
      accent="text-accent-text"
      state={state}
      stats={
        r && (
          <>
            <span>
              {dict.panel.model}: <span dir="ltr">{r.model}</span>
            </span>
            <span>
              {dict.panel.servedBy}: <span dir="ltr">{r.provider}</span>
              {r.fallback && <span className="ms-1 rounded bg-beta-soft px-1.5 text-beta">{dict.panel.fallback}</span>}
            </span>
            {(r.source ?? "live") === "live" && <span>{formatCost(r.costUsd, dict.panel.costNA, dict.panel.costFree)}</span>}
            <SourceTag source={r.source} />
            <span className="text-live-text">{dict.panel.typed}</span>
          </>
        )
      }
    >
      <RecordedFor message={r?.recordedFor} />
      {r?.simulated && (
        <p className="rounded-btn bg-beta-soft px-3 py-2 text-xs text-beta">
          {dict.panel.simulated}
        </p>
      )}
      {r &&
        Object.entries(questions).map(([name, q]) =>
          r.answers[name] ? <AnswerBar key={name} name={name} question={q} answer={r.answers[name]} /> : null,
        )}
    </Panel>
  );
}
