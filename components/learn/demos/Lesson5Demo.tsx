"use client";

import { useMemo, useRef, useState } from "react";
import type { LearnUi } from "@/lib/learn";
import { isolateLatin } from "@/lib/bidi";
import { snippets } from "@/lib/snippets";
import { MAX_INPUT_CHARS, MAX_QUESTIONS, QuestionSet, type System1Result } from "@/lib/schemas";
import { useI18n } from "../../I18nProvider";
import { LiveBanner, useLiveRun } from "../../live/useLiveRun";
import type { PanelState } from "../../Panel";
import { System1Panel } from "../../System1Panel";
import { CostCalculator, type CostStats } from "./CostCalculator";

/**
 * Lesson 5: build up to 6 typed questions, ask Jev live (one run, behind every limit), copy
 * the same request as TypeScript or Python, and price it with the cost calculator. Validation is the server's own schema, so what the
 * builder accepts is exactly what /api/system1 accepts.
 */

type Kind = "noul" | "choice" | "score";
type Draft = {
  id: number;
  name: string;
  type: Kind;
  instructions: string;
  options: { key: string; desc: string }[];
  levels: string[];
};

const MAX_OPTIONS = 10;
const MAX_LEVELS = 10;
const slug = (v: string) => v.toLowerCase().replace(/[^a-z0-9_]/g, "_").slice(0, 40);

let nextId = 1;
const draft = (d: Omit<Draft, "id">): Draft => ({ id: nextId++, ...d });

const START: Omit<Draft, "id">[] = [
  {
    name: "complains_about_wait",
    type: "noul",
    instructions: "Does the customer complain about waiting time?",
    options: [],
    levels: [],
  },
  {
    name: "topic",
    type: "choice",
    instructions: "What is the main topic of the review?",
    options: [
      { key: "food", desc: "taste, dishes, portions" },
      { key: "service", desc: "staff, waiting, attitude" },
      { key: "price", desc: "cost, value for money" },
      { key: "ambience", desc: "noise, decor, atmosphere" },
    ],
    levels: [],
  },
  {
    name: "sentiment",
    type: "score",
    instructions: "How positive is the review overall?",
    options: [],
    levels: ["very negative", "negative", "mixed", "positive", "very positive"],
  },
];

function toQuestionSet(drafts: Draft[]) {
  return Object.fromEntries(
    drafts.map((d) => {
      if (d.type === "noul") return [d.name, { type: "noul", instructions: d.instructions }];
      if (d.type === "choice")
        return [d.name, { type: "choice", instructions: d.instructions, criteria: Object.fromEntries(d.options.map((o) => [o.key, o.desc])) }];
      return [d.name, { type: "score", instructions: d.instructions, criteria: d.levels }];
    }),
  );
}

export function Lesson5Demo({ ui, stats }: { ui: LearnUi; stats: CostStats }) {
  const [message, setMessage] = useState(ui.sampleMessage);
  const [drafts, setDrafts] = useState<Draft[]>(() => START.map(draft));
  const [s1, setS1] = useState<PanelState<System1Result>>({ status: "idle" });
  const live = useLiveRun();
  const abortRef = useRef<AbortController | null>(null);
  const running = s1.status === "running";

  const raw = useMemo(() => toQuestionSet(drafts), [drafts]);
  const names = drafts.map((d) => d.name);
  const duplicate = new Set(names).size !== names.length;
  const parsed = QuestionSet.safeParse(raw);
  const error = duplicate ? ui.duplicate : parsed.success ? null : (parsed.error.issues[0]?.message ?? "invalid");
  // Answers are drawn against the questions they were asked with, not the ones being edited now.
  const [askedWith, setAskedWith] = useState<QuestionSet | null>(null);

  const update = (id: number, patch: Partial<Draft>) => setDrafts((ds) => ds.map((d) => (d.id === id ? { ...d, ...patch } : d)));

  function ask() {
    if (!parsed.success || duplicate || !message.trim() || live.blocked) return;
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    const startedAt = performance.now();
    setAskedWith(parsed.data);
    setS1({ status: "running", startedAt });
    live
      .request<System1Result>(1, { message: message.trim(), scenario: "support", questions: parsed.data }, setS1, {
        signal: ac.signal,
        startedAt,
      })
      .then(live.refreshUsage);
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-muted">{ui.builderMessage}</span>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={MAX_INPUT_CHARS}
              rows={3}
              dir="auto"
              className="w-full resize-y rounded-btn border border-line bg-bg p-3 text-sm text-ink outline-none focus:border-accent"
            />
          </label>

          <h3 className="text-xs font-semibold text-muted">
            {ui.builderTitle} <span className="font-mono text-subtle" dir="ltr">({drafts.length}/{MAX_QUESTIONS})</span>
          </h3>
          {drafts.map((d) => (
            <QuestionEditor key={d.id} d={d} ui={ui} update={(p) => update(d.id, p)} remove={drafts.length > 1 ? () => setDrafts((ds) => ds.filter((x) => x.id !== d.id)) : undefined} />
          ))}
          {drafts.length < MAX_QUESTIONS && (
            <button
              type="button"
              onClick={() => setDrafts((ds) => [...ds, draft({ name: `question_${ds.length + 1}`, type: "noul", instructions: "", options: [], levels: [] })])}
              className="w-full rounded-btn border border-dashed border-line px-3 py-2 text-sm text-muted hover:border-accent hover:text-accent-text"
            >
              + {ui.addQuestion}
            </button>
          )}

          {error && (
            <p role="alert" className="rounded-btn bg-danger-soft px-3 py-2 text-sm text-danger-text">
              {ui.fixFirst} <span dir="auto">{error}</span>
            </p>
          )}
          {live.humanCheck}
          <button
            type="button"
            onClick={ask}
            disabled={!!error || !message.trim() || running || live.blocked}
            className="w-full rounded-btn bg-accent px-5 py-2.5 text-sm font-semibold text-accent-ink shadow-glow transition hover:bg-accent-hover disabled:opacity-40"
          >
            {running ? ui.asking : ui.ask}
          </button>
          <LiveBanner banner={live.banner} usage={live.usage} />
        </div>
        <System1Panel state={s1} questions={askedWith ?? (parsed.success ? parsed.data : {})} />
      </div>

      <Snippets ui={ui} message={message.trim()} questions={raw} />
      <CostCalculator ui={ui} stats={stats} />
    </div>
  );
}

// No width here: each field sets its own, so a fixed width is never overridden by w-full.
const input = "rounded-btn border border-line bg-bg px-2.5 py-1.5 text-sm text-ink outline-none focus:border-accent";

function QuestionEditor({ d, ui, update, remove }: { d: Draft; ui: LearnUi; update: (p: Partial<Draft>) => void; remove?: () => void }) {
  const { dict } = useI18n();
  return (
    <div className="space-y-2 rounded-tile border border-line bg-surface p-3">
      <div className="flex gap-2">
        <input
          value={d.name}
          onChange={(e) => update({ name: slug(e.target.value) })}
          aria-label={ui.qName}
          dir="ltr"
          className={`${input} min-w-0 flex-1 font-mono`}
        />
        <select
          value={d.type}
          aria-label={ui.qType}
          onChange={(e) => {
            const type = e.target.value as Kind;
            update({
              type,
              options: type === "choice" && d.options.length < 2 ? [{ key: "option_a", desc: "" }, { key: "option_b", desc: "" }] : d.options,
              levels: type === "score" && d.levels.length < 2 ? ["low", "medium", "high"] : d.levels,
            });
          }}
          title={dict.qtypes[d.type].tip}
          className={`${input} w-40 shrink-0`}
        >
          {/* Friendly name for people, code name in brackets: it's what the snippets below use. */}
          {(["noul", "choice", "score"] as const).map((k) => (
            <option key={k} value={k} title={dict.qtypes[k].tip}>
              {dict.qtypes[k].label} ({isolateLatin(k)})
            </option>
          ))}
        </select>
        {remove && (
          <button type="button" onClick={remove} aria-label={ui.remove} className="shrink-0 rounded-btn px-2 text-subtle hover:text-danger-text">
            ✕
          </button>
        )}
      </div>
      <input
        value={d.instructions}
        onChange={(e) => update({ instructions: e.target.value.slice(0, 200) })}
        placeholder={ui.qInstructions}
        aria-label={ui.qInstructions}
        dir="auto"
        className={`${input} w-full min-w-0`}
      />

      {d.type === "choice" && (
        <div className="space-y-1.5">
          <span className="text-[11px] text-subtle">{ui.options}</span>
          {d.options.map((o, i) => (
            <div key={i} className="flex gap-1.5">
              <input
                value={o.key}
                onChange={(e) => update({ options: d.options.map((x, j) => (j === i ? { ...x, key: slug(e.target.value) } : x)) })}
                aria-label={`${ui.options} ${i + 1}`}
                dir="ltr"
                className={`${input} w-32 shrink-0 font-mono`}
              />
              <input
                value={o.desc}
                onChange={(e) => update({ options: d.options.map((x, j) => (j === i ? { ...x, desc: e.target.value.slice(0, 200) } : x)) })}
                aria-label={`${ui.options} ${i + 1}`}
                dir="auto"
                className={`${input} w-full min-w-0`}
              />
              {d.options.length > 2 && (
                <button type="button" onClick={() => update({ options: d.options.filter((_, j) => j !== i) })} aria-label={ui.remove} className="px-1.5 text-subtle hover:text-danger-text">
                  ✕
                </button>
              )}
            </div>
          ))}
          {d.options.length < MAX_OPTIONS && (
            <button type="button" onClick={() => update({ options: [...d.options, { key: `option_${d.options.length + 1}`, desc: "" }] })} className="text-xs text-accent-text hover:underline">
              + {ui.addOption}
            </button>
          )}
        </div>
      )}

      {d.type === "score" && (
        <div className="space-y-1.5">
          <span className="text-[11px] text-subtle">{ui.levels}</span>
          {d.levels.map((l, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <span className="w-5 shrink-0 text-end font-mono text-xs text-subtle" dir="ltr">{i}</span>
              <input
                value={l}
                onChange={(e) => update({ levels: d.levels.map((x, j) => (j === i ? e.target.value.slice(0, 60) : x)) })}
                aria-label={`${ui.levels} ${i}`}
                dir="auto"
                className={`${input} w-full min-w-0`}
              />
              {d.levels.length > 2 && (
                <button type="button" onClick={() => update({ levels: d.levels.filter((_, j) => j !== i) })} aria-label={ui.remove} className="px-1.5 text-subtle hover:text-danger-text">
                  ✕
                </button>
              )}
            </div>
          ))}
          {d.levels.length < MAX_LEVELS && (
            <button type="button" onClick={() => update({ levels: [...d.levels, ""] })} className="text-xs text-accent-text hover:underline">
              + {ui.addLevel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ── Snippets ─────────────────────────────────────────────────

function Snippets({ ui, message, questions }: { ui: LearnUi; message: string; questions: Record<string, unknown> }) {
  const { ts, py } = snippets(message, questions);
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-bold text-ink">{ui.snippetsTitle}</h3>
      <p className="text-xs text-subtle">{ui.snippetsNote}</p>
      <div className="grid gap-4 lg:grid-cols-2">
        <Code title="TypeScript" code={ts} ui={ui} />
        <Code title="Python" code={py} ui={ui} />
      </div>
    </div>
  );
}

function Code({ title, code, ui }: { title: string; code: string; ui: LearnUi }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked: the code is still selectable */
    }
  }
  return (
    <div className="overflow-hidden rounded-tile border border-line bg-bg">
      <div className="flex items-center justify-between border-b border-line px-3 py-2">
        <bdi className="font-mono text-xs font-semibold text-muted">{title}</bdi>
        <button type="button" onClick={copy} className="rounded-btn px-2 py-0.5 text-xs text-accent-text hover:bg-accent-soft">
          {copied ? ui.copied : ui.copy}
        </button>
      </div>
      <pre dir="ltr" className="max-h-96 overflow-auto p-3 font-mono text-xs leading-relaxed text-ink-2">
        {code}
      </pre>
    </div>
  );
}
