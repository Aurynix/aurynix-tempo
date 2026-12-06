"use client";

import { useEffect, useRef, useState } from "react";
import type { LearnUi } from "@/lib/learn";
import type { Answer, QuestionSet, System1Result } from "@/lib/schemas";
import { AnswerBar } from "../../AnswerBar";

/**
 * The request Jev gets (state + typed questions) and its answers filling in one field at a time.
 * Uses a recorded run of the real model: no network call, $0.
 */
export function Lesson2Demo({
  ui,
  message,
  questions,
  recorded,
}: {
  ui: LearnUi;
  message: string;
  questions: QuestionSet;
  recorded: System1Result;
}) {
  const names = Object.keys(questions);
  const [shown, setShown] = useState(0);
  const [sending, setSending] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  function send() {
    timers.current.forEach(clearTimeout);
    setShown(0);
    setSending(true);
    // Real latency first, then one field per beat so the eye can follow.
    const first = Math.max(250, recorded.latencyMs);
    names.forEach((_, i) => {
      timers.current.push(
        setTimeout(() => {
          setShown(i + 1);
          if (i === names.length - 1) setSending(false);
        }, first + i * 350),
      );
    });
  }

  const request = { state: { message }, questions };
  const response = Object.fromEntries(names.slice(0, shown).map((n) => [n, compact(recorded.answers[n])]));

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-muted">{ui.stateLabel}</h3>
          <p dir="auto" className="rounded-btn border border-line bg-bg p-3 text-sm text-ink-2">
            {message}
          </p>
          <h3 className="pt-2 text-xs font-semibold text-muted">{ui.questionsLabel}</h3>
          <pre dir="ltr" className="max-h-72 overflow-auto rounded-btn border border-line bg-bg p-3 font-mono text-xs text-ink-2">
            {JSON.stringify(request.questions, null, 2)}
          </pre>
          <button
            type="button"
            onClick={send}
            disabled={sending}
            className="w-full rounded-btn bg-accent px-5 py-2.5 text-sm font-semibold text-accent-ink shadow-glow transition hover:bg-accent-hover disabled:opacity-40"
          >
            {sending ? ui.sending : ui.send}
          </button>
          <p className="text-xs text-subtle">{ui.recordedRun}</p>
        </div>
        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-muted">{ui.answersLabel}</h3>
          {names.map((n, i) =>
            i < shown ? (
              <AnswerBar key={n} name={n} question={questions[n]} answer={recorded.answers[n]} />
            ) : (
              <div key={n} className="flex h-14 items-center rounded-btn border border-dashed border-line px-3">
                <span className="font-mono text-xs text-subtle" dir="ltr">
                  {questions[n].type} · {n}
                </span>
                {sending && i === shown && <span className="ms-auto h-2 w-16 animate-pulse rounded-full bg-line" />}
              </div>
            ),
          )}
          <h3 className="pt-2 text-xs font-semibold text-muted">{ui.rawLabel}</h3>
          <pre dir="ltr" className="min-h-24 overflow-auto rounded-btn border border-line bg-bg p-3 font-mono text-xs text-ink-2">
            {shown ? JSON.stringify(response, null, 2) : "{ }"}
          </pre>
        </div>
      </div>
    </div>
  );
}

/** Round probabilities so the JSON stays readable. */
function compact(a: Answer | undefined): unknown {
  if (!a) return null;
  const r = (x: number) => Math.round(x * 100) / 100;
  if (a.type === "noul") return { p: r(a.p) };
  if (a.type === "choice")
    return { choice: a.choice, probabilities: Object.fromEntries(Object.entries(a.probabilities).map(([k, v]) => [k, r(v)])) };
  return { score: r(a.score), probabilities: a.probabilities?.map(r) };
}
