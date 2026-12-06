"use client";

import { useRef, useState } from "react";
import type { LearnUi } from "@/lib/learn";
import { SCENARIOS } from "@/lib/questions";
import { MAX_INPUT_CHARS, type System1Result } from "@/lib/schemas";
import { useI18n } from "../../I18nProvider";
import { LiveBanner, useLiveRun } from "../../live/useLiveRun";
import type { PanelState } from "../../Panel";
import { System1Panel } from "../../System1Panel";

/**
 * Edit a support message and ask Jev. Samples are recorded ($0); anything else is a live run,
 * behind every limit (human check, per-visitor, daily caps). One run per click: System 1 only.
 */
export function Lesson3Demo({ ui }: { ui: LearnUi }) {
  const { dict } = useI18n();
  const samples = dict.scenarios.support.samples;
  const questions = SCENARIOS.support.questions;
  const [message, setMessage] = useState(samples[2].text);
  const [s1, setS1] = useState<PanelState<System1Result>>({ status: "idle" });
  const live = useLiveRun();
  const abortRef = useRef<AbortController | null>(null);
  const running = s1.status === "running";

  function ask() {
    const text = message.trim();
    if (!text || text.length > MAX_INPUT_CHARS || live.blocked) return;
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    const startedAt = performance.now();
    setS1({ status: "running", startedAt });
    live.request<System1Result>(1, { message: text, scenario: "support" }, setS1, { signal: ac.signal, startedAt }).then(
      live.refreshUsage,
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-3">
        <div className="space-y-3 rounded-tile border border-line bg-surface p-4 shadow-card">
          <div className="flex flex-wrap gap-2">
            {samples.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => setMessage(s.text)}
                className="rounded-full border border-line bg-surface-2 px-3 py-1 text-xs font-medium text-muted transition hover:border-accent hover:text-accent-text"
              >
                {s.label}
              </button>
            ))}
          </div>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) ask();
            }}
            maxLength={MAX_INPUT_CHARS}
            rows={4}
            aria-label={ui.messageLabel}
            dir="auto"
            className="w-full resize-y rounded-btn border border-line bg-bg p-3 text-sm text-ink outline-none transition focus:border-accent"
          />
          {live.humanCheck}
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs text-subtle" dir="ltr">
              {message.length}/{MAX_INPUT_CHARS}
            </span>
            <button
              type="button"
              onClick={ask}
              disabled={!message.trim() || running || live.blocked}
              className="rounded-btn bg-accent px-5 py-2.5 text-sm font-semibold text-accent-ink shadow-glow transition hover:bg-accent-hover disabled:opacity-40"
            >
              {running ? ui.asking : ui.ask}
            </button>
          </div>
          <p className="text-xs text-subtle">{ui.freeNote}</p>
        </div>
        <dl className="space-y-1.5 rounded-tile border border-line bg-surface p-4 text-xs">
          {(
            [
              ["noul", ui.legendNoul],
              ["choice", ui.legendChoice],
              ["score", ui.legendScore],
            ] as const
          ).map(([t, d]) => (
            <div key={t} className="flex gap-2">
              <dt className="w-14 shrink-0 font-mono font-semibold text-accent-text" dir="ltr">
                {t}
              </dt>
              <dd className="text-muted">{d}</dd>
            </div>
          ))}
        </dl>
        <LiveBanner banner={live.banner} usage={live.usage} />
      </div>
      <System1Panel state={s1} questions={questions} />
    </div>
  );
}
