"use client";

import { useState } from "react";
import type { LearnUi, QuizItem } from "@/lib/learn";
import { useProgress } from "./progress";

/** Two questions; explanations show after each answer. Both right → the lesson counts as done. */
export function Quiz({ lesson, items, ui }: { lesson: number; items: QuizItem[]; ui: LearnUi }) {
  const [picked, setPicked] = useState<(number | null)[]>(() => items.map(() => null));
  const { complete, isDone } = useProgress();

  function choose(qi: number, oi: number) {
    const next = picked.map((p, i) => (i === qi ? oi : p));
    setPicked(next);
    if (next.every((p, i) => p === items[i].answer)) complete(lesson);
  }

  return (
    <div className="space-y-5">
      {items.map((item, qi) => {
        const p = picked[qi];
        const right = p === item.answer;
        return (
          <fieldset key={qi} className="space-y-2">
            <legend className="mb-2 text-sm font-semibold text-ink">
              {qi + 1}. {item.q}
            </legend>
            <div className="grid gap-2">
              {item.options.map((opt, oi) => {
                const chosen = p === oi;
                return (
                  <button
                    key={oi}
                    type="button"
                    onClick={() => choose(qi, oi)}
                    aria-pressed={chosen}
                    className={`rounded-btn border px-3 py-2 text-start text-sm transition ${
                      chosen
                        ? oi === item.answer
                          ? "border-live bg-live-soft text-live-text"
                          : "border-danger bg-danger-soft text-danger-text"
                        : "border-line bg-bg text-ink-2 hover:border-line-strong"
                    }`}
                  >
                    <span dir="auto">{opt}</span>
                  </button>
                );
              })}
            </div>
            {p !== null && (
              <p role="status" className="text-sm text-muted">
                <span className={`font-semibold ${right ? "text-live-text" : "text-danger-text"}`}>
                  {right ? ui.correct : ui.wrong}
                </span>{" "}
                {right ? item.why : ui.tryAgain}
              </p>
            )}
          </fieldset>
        );
      })}
      {isDone(lesson) && (
        <p className="rounded-btn bg-live-soft px-3 py-2 text-sm font-semibold text-live-text">{ui.completed}</p>
      )}
    </div>
  );
}
