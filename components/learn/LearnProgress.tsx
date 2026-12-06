"use client";

import Link from "next/link";
import { localePath, type Locale } from "@/lib/i18n";
import { LESSON_COUNT, LESSON_NUMBERS, type LearnUi } from "@/lib/learn";
import { useProgress } from "./progress";

/** Ten steps, one per lesson: filled when done, outlined for the current one. Each step links to its lesson. */
export function LearnProgress({ lang, ui, current }: { lang: Locale; ui: LearnUi; current?: number }) {
  const { done } = useProgress();
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-subtle">
        <span>{ui.of.replace("{done}", String(done.length)).replace("{total}", String(LESSON_COUNT))}</span>
        <Link href={localePath(lang, "/learn")} className="hover:text-ink">
          {ui.overview}
        </Link>
      </div>
      <ol className="flex gap-1" aria-label={ui.of.replace("{done}", String(done.length)).replace("{total}", String(LESSON_COUNT))}>
        {LESSON_NUMBERS.map((n) => (
          <li key={n} className="flex-1">
            <Link
              href={localePath(lang, `/learn/${n}`)}
              aria-label={ui.lesson.replace("{n}", String(n))}
              aria-current={n === current ? "step" : undefined}
              className={`block h-2 rounded-full transition ${
                done.includes(n) ? "bg-accent" : n === current ? "bg-accent-soft ring-1 ring-accent" : "bg-line hover:bg-line-strong"
              }`}
            />
          </li>
        ))}
      </ol>
    </div>
  );
}
