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
          {/* The model's verbatim text (with code names) is one click away; it opens by itself when nothing could be parsed. */}
          <details key={r.raw} open={!r.answers} className="group rounded-btn border border-line bg-bg">
            <summary className="cursor-pointer select-none list-none px-3 py-2 text-xs font-medium text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
              <span className="me-1 inline-block transition rtl:rotate-180 group-open:rotate-90 rtl:group-open:rotate-90" aria-hidden>▸</span>
              {dict.panel.rawToggle}
            </summary>
            <pre dir="auto" className="max-h-40 overflow-auto whitespace-pre-wrap break-words border-t border-line p-3 font-mono text-xs text-ink-2 [overflow-wrap:anywhere]">
              {r.raw || dict.panel.empty}
            </pre>
          </details>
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
