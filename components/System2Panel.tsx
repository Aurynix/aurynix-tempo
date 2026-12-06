"use client";

import type { QuestionSet, System2Result } from "@/lib/schemas";
import { AnswerBar } from "./AnswerBar";
import { useI18n } from "./I18nProvider";
import { Panel, RecordedFor, SourceTag, formatCost, type PanelState } from "./Panel";

const PARSE_CLS = { strict: "text-live-text", cleaned: "text-beta", failed: "text-danger-text" } as const;

export function System2Panel({ state, questions }: { state: PanelState<System2Result>; questions: QuestionSet }) {
  const { dict } = useI18n();
  const parseLabel = { strict: dict.panel.parsed, cleaned: dict.panel.cleaned, failed: dict.panel.failed };
  const r = state.status === "done" ? state.result : null;
  return (
    <Panel
      title={dict.panel.s2Title}
      subtitle={dict.panel.s2Subtitle}
      accent="text-ink"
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
            {r.usage && (
              <span>
                {dict.panel.tokens}: {r.usage.inputTokens} {dict.panel.tokensIn} / {r.usage.outputTokens} {dict.panel.tokensOut}
              </span>
            )}
            {(r.source ?? "live") === "live" && <span>{formatCost(r.costUsd, dict.panel.costNA, dict.panel.costFree)}</span>}
            <SourceTag source={r.source} />
            <span className={PARSE_CLS[r.parse]}>{parseLabel[r.parse]}</span>
          </>
        )
      }
    >
      {r && (
        <>
          <RecordedFor message={r.recordedFor} />
          <pre dir="auto" className="max-h-40 overflow-auto whitespace-pre-wrap break-words [overflow-wrap:anywhere] rounded-btn border border-line bg-bg p-3 font-mono text-xs text-ink-2">
            {r.raw || dict.panel.empty}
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
