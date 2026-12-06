"use client";

import Link from "next/link";
import { localePath, type Locale } from "@/lib/i18n";
import type { LearnUi, Lesson } from "@/lib/learn";
import { useProgress } from "./progress";

/** Overview cards with each lesson's state, plus a start/continue button. */
export function LessonList({ lang, ui, lessons }: { lang: Locale; ui: LearnUi; lessons: Lesson[] }) {
  const { done, isDone, reset } = useProgress();
  const next = lessons.find((l) => l.ready && !isDone(l.n)) ?? lessons[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href={localePath(lang, `/learn/${next.n}`)}
          className="rounded-btn bg-accent px-5 py-2.5 text-sm font-semibold text-accent-ink shadow-glow transition hover:bg-accent-hover"
        >
          {done.length ? ui.continue.replace("{n}", String(next.n)) : ui.start}
        </Link>
        {done.length > 0 && (
          <button type="button" onClick={reset} className="text-xs text-subtle underline hover:text-ink">
            {ui.reset}
          </button>
        )}
      </div>
      <ol className="grid gap-3 sm:grid-cols-2">
        {lessons.map((l) => {
          const finished = isDone(l.n);
          return (
            <li key={l.n}>
              <Link
                href={localePath(lang, `/learn/${l.n}`)}
                className={`flex h-full gap-4 rounded-tile border p-4 transition ${
                  l.ready ? "border-line bg-surface hover:border-accent" : "border-dashed border-line bg-surface/50"
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-mono text-sm font-bold ${
                    finished ? "bg-accent text-accent-ink" : "bg-surface-2 text-ink-2"
                  }`}
                  aria-hidden
                >
                  {finished ? "✓" : l.n}
                </span>
                <span className="min-w-0 space-y-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-ink">{l.title}</span>
                    {finished && <span className="rounded bg-live-soft px-1.5 text-[11px] font-semibold text-live-text">{ui.done}</span>}
                    {!l.ready && <span className="rounded bg-soon-soft px-1.5 text-[11px] font-semibold text-soon">{ui.comingSoon}</span>}
                  </span>
                  <span className="block text-xs text-muted">{l.summary}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
