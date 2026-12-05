import type { Answer, Question } from "@/lib/schemas";
import { band, choiceIsConfident } from "@/lib/policy";

const pct = (p: number) => `${Math.round(p * 100)}%`;

function Bar({ label, value, highlight }: { label: string; value: number; highlight?: boolean }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className={`w-24 shrink-0 truncate ${highlight ? "font-medium text-ink" : "text-subtle"}`}>{label}</span>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-line">
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${highlight ? "bg-accent" : "bg-subtle/40"}`}
          style={{ width: pct(Math.max(0, Math.min(1, value))) }}
        />
      </div>
      <span className="w-10 text-right font-mono tabular-nums text-muted">{pct(value)}</span>
    </div>
  );
}

const BAND_STYLE = {
  auto_yes: "bg-live-soft text-live-text",
  auto_no: "bg-surface text-muted ring-1 ring-line",
  human: "bg-beta-soft text-beta",
} as const;
const BAND_LABEL = { auto_yes: "auto: yes", auto_no: "auto: no", human: "→ human" } as const;

function Pill({ className, children }: { className: string; children: React.ReactNode }) {
  return <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${className}`}>{children}</span>;
}

/** Renders one answer. `hard` = an LLM answer (no real probabilities to show). */
export function AnswerBar({
  name,
  question,
  answer,
  hard = false,
}: {
  name: string;
  question: Question;
  answer: Answer;
  hard?: boolean;
}) {
  let header: React.ReactNode = null;
  let body: React.ReactNode = null;

  if (answer.type === "noul") {
    const b = band(answer.p);
    header = hard ? (
      <Pill className="bg-surface text-ink-2 ring-1 ring-line">{answer.p >= 0.5 ? "yes" : "no"}</Pill>
    ) : (
      <Pill className={BAND_STYLE[b]}>{BAND_LABEL[b]}</Pill>
    );
    if (!hard) body = <Bar label="P(yes)" value={answer.p} highlight />;
  } else if (answer.type === "choice") {
    const confident = choiceIsConfident(answer.confidence);
    header = (
      <Pill className={hard ? "bg-surface text-ink-2 ring-1 ring-line" : confident ? BAND_STYLE.auto_yes : BAND_STYLE.human}>
        {answer.choice}
        {!hard && !confident && " · low confidence"}
      </Pill>
    );
    if (!hard)
      body = Object.entries(answer.probabilities)
        .sort((a, b) => b[1] - a[1])
        .map(([k, v]) => <Bar key={k} label={k} value={v} highlight={k === answer.choice} />);
  } else if (question.type === "score") {
    const levels = question.criteria;
    const nearest = levels[Math.round(Math.max(0, Math.min(levels.length - 1, answer.score)))];
    header = (
      <Pill className="bg-surface text-ink-2 ring-1 ring-line">
        {hard ? nearest : `${answer.score.toFixed(2)} · ${nearest}`}
      </Pill>
    );
    if (!hard && answer.probabilities)
      body = answer.probabilities.map((p, i) => (
        <Bar key={i} label={levels[i] ?? String(i)} value={p} highlight={levels[i] === nearest} />
      ));
  }

  return (
    <div className="space-y-2 rounded-btn border border-line bg-surface-2/60 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <span className="font-mono text-xs text-subtle">{question.type}</span>{" "}
          <span className="text-sm font-medium text-ink">{name}</span>
        </div>
        {header}
      </div>
      {body && <div className="space-y-1">{body}</div>}
    </div>
  );
}
