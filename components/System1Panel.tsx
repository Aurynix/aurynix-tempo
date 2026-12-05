"use client";

import type { QuestionSet, System1Result } from "@/lib/schemas";
import { AnswerBar } from "./AnswerBar";
import { Panel, formatCost, type PanelState } from "./Panel";

export function System1Panel({ state, questions }: { state: PanelState<System1Result>; questions: QuestionSet }) {
  const r = state.status === "done" ? state.result : null;
  return (
    <Panel
      title="⚡ System 1 · Jev"
      subtitle="Typed decisions + calibrated probabilities"
      accent="text-accent-text"
      state={state}
      stats={
        r && (
          <>
            <span>model: {r.model}</span>
            <span>{formatCost(r.costUsd)}</span>
            <span className="text-live-text">output: typed ✓</span>
          </>
        )
      }
    >
      {r?.simulated && (
        <p className="rounded-btn bg-beta-soft px-3 py-2 text-xs text-beta">
          Simulated: keyword heuristics, not Jev. Set <code>S1_BASE_URL</code> to use the real model.
        </p>
      )}
      {r &&
        Object.entries(questions).map(([name, q]) =>
          r.answers[name] ? <AnswerBar key={name} name={name} question={q} answer={r.answers[name]} /> : null,
        )}
    </Panel>
  );
}
