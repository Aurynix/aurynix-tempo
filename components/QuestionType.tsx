"use client";

import { useI18n } from "./I18nProvider";

type Kind = "noul" | "choice" | "score";

/**
 * Friendly name for a question type ("Yes / No", "Pick one", "Scale") with a short explanation
 * as a tooltip. Focusable, so keyboard and screen-reader users get the explanation too.
 */
export function QuestionType({ type }: { type: Kind }) {
  const { dict } = useI18n();
  const t = dict.qtypes[type];
  return (
    <span
      tabIndex={0}
      title={t.tip}
      aria-label={`${t.label}: ${t.tip}`}
      className="inline-block shrink-0 cursor-help rounded border border-line px-1.5 text-[11px] font-medium text-subtle outline-none focus-visible:border-accent"
    >
      {t.label}
    </span>
  );
}
