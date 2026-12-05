"use client";

import type { QuestionSet, System2Result } from "@/lib/schemas";
import { AnswerBar } from "./AnswerBar";
import { Panel, formatCost, type PanelState } from "./Panel";

const PARSE = {
  strict: { label: "parsed ✓", cls: "text-live-text" },
  cleaned: { label: "parsed after cleanup ⚠", cls: "text-beta" },
  failed: { label: "parse failed ✗", cls: "text-danger-text" },
} as const;

export function System2Panel({ state, questions }: { state: PanelState<System2Result>; questions: QuestionSet }) {
  const r = state.status === "done" ? state.result : null;
  return (
    <Panel
      title="🧠 System 2 · LLM"
      subtitle="Free text, which we then try to parse"
      accent="text-ink"
      state={state}
      stats={
        r && (
          <>
            <span>model: {r.model}</span>
            {r.usage && (
              <span>
                tokens: {r.usage.inputTokens} in / {r.usage.outputTokens} out
              </span>
            )}
            <span>{formatCost(r.costUsd)}</span>
            <span className={PARSE[r.parse].cls}>{PARSE[r.parse].label}</span>
          </>
        )
      }
    >
      {r && (
        <>
          <pre className="max-h-40 overflow-auto whitespace-pre-wrap rounded-btn border border-line bg-bg p-3 font-mono text-xs text-ink-2">
            {r.raw || "(empty response — thinking tokens may have used up max_tokens)"}
          </pre>
          {r.answers &&
            Object.entries(questions).map(([name, q]) =>
              r.answers![name] ? (
                <AnswerBar key={name} name={name} question={q} answer={r.answers![name]} hard />
              ) : null,
            )}
        </>
      )}
    </Panel>
  );
}
