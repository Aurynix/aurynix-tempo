import "server-only";
import evalSet from "../data/eval-set.json";
import jevRun from "../data/results/jev.json";
import llmRun from "../data/results/llm-gateway.json";
import pipelineRun from "../data/results/pipeline.json";
import probes from "../data/results/trust-probes.json";

/**
 * Recorded results shaped for the lessons. Everything here is computed from files in data/:
 * the pages make no model calls, and no number is typed in by hand.
 */

// ---------- Evaluation (lessons 2 and 3) ----------

type Answer =
  | { type: "noul"; p: number }
  | { type: "choice"; choice: string }
  | { type: "score"; score: number };
type EvalItem = { id: string; scenario: string; lang: string; message: string; expected: Record<string, boolean | string | number>; alt?: Record<string, string[]> };
type RunFile = { date: string; results: { id: string; answers?: Record<string, Answer> }[] };

const ITEMS = (evalSet as unknown as { items: EvalItem[] }).items;

/** Same rule as scripts/run-eval.ts: yes/no and choice must match (or be an allowed alternative); scores within ±1 level. */
function isCorrect(field: string, a: Answer | undefined, item: EvalItem): boolean {
  const want = item.expected[field];
  if (!a) return false;
  if (a.type === "noul") return typeof want === "boolean" && a.p >= 0.5 === want;
  if (a.type === "choice") return a.choice === want || !!item.alt?.[field]?.includes(a.choice);
  return typeof want === "number" && Math.abs(a.score - want) <= 1;
}

type YesNo = { id: string; field: string; p: number; truth: boolean };

function score(run: RunFile) {
  let right = 0;
  let total = 0;
  const yesNo: YesNo[] = [];
  for (const r of run.results) {
    const item = ITEMS.find((i) => i.id === r.id)!;
    for (const [field, want] of Object.entries(item.expected)) {
      const a = r.answers?.[field];
      total++;
      if (isCorrect(field, a, item)) right++;
      if (typeof want === "boolean" && a?.type === "noul") yesNo.push({ id: r.id, field, p: a.p, truth: want });
    }
  }
  return { right, total, yesNo };
}

export type CalBin = { from: number; to: number; n: number; yes: number };
export type GreyStep = { low: number; high: number; auto: number; autoRight: number; total: number };
export type ConfidentMiss = { id: string; lang: string; message: string; field: string; truth: boolean; llmP: number; jevP: number | null };
export type EvalData = {
  items: number;
  langs: number;
  scenarios: number;
  jev: { right: number; total: number };
  llm: { right: number; total: number };
  yesNoTotal: number;
  calibration: CalBin[];
  grey: GreyStep[];
  llmYesNoWrong: number;
  /** LLM yes/no answers given with certainty (0 or 1) that were wrong. */
  llmMisses: ConfidentMiss[];
  /** Jev yes/no answers outside the 0.1–0.9 grey zone that were wrong. */
  jevConfidentWrong: number;
};

const BIN_EDGES = [0, 0.1, 0.3, 0.5, 0.7, 0.9, 1];
const GREY_STEPS: [number, number][] = [
  [0.5, 0.5],
  [0.3, 0.7],
  [0.2, 0.8],
  [0.1, 0.9],
  [0.05, 0.95],
  [0.02, 0.98],
];

export function evalData(): EvalData {
  const jev = score(jevRun as unknown as RunFile);
  const llm = score(llmRun as unknown as RunFile);

  const calibration = BIN_EDGES.slice(0, -1).map((from, i) => {
    const to = BIN_EDGES[i + 1];
    const inBin = jev.yesNo.filter((x) => x.p >= from && (i === BIN_EDGES.length - 2 ? x.p <= to : x.p < to));
    return { from, to, n: inBin.length, yes: inBin.filter((x) => x.truth).length };
  });

  const grey = GREY_STEPS.map(([low, high]) => {
    const auto = jev.yesNo.filter((x) => x.p >= high || x.p <= low);
    return { low, high, auto: auto.length, autoRight: auto.filter((x) => x.p >= high === x.truth).length, total: jev.yesNo.length };
  });

  const llmWrong = llm.yesNo.filter((x) => x.p >= 0.5 !== x.truth);
  const llmMisses = llmWrong
    .filter((x) => x.p === 0 || x.p === 1)
    .map((x) => {
      const item = ITEMS.find((i) => i.id === x.id)!;
      const j = jev.yesNo.find((y) => y.id === x.id && y.field === x.field);
      return { id: x.id, lang: item.lang, message: item.message, field: x.field, truth: x.truth, llmP: x.p, jevP: j?.p ?? null };
    });

  return {
    items: ITEMS.length,
    langs: new Set(ITEMS.map((i) => i.lang.slice(0, 2))).size,
    scenarios: new Set(ITEMS.map((i) => i.scenario)).size,
    jev: { right: jev.right, total: jev.total },
    llm: { right: llm.right, total: llm.total },
    yesNoTotal: jev.yesNo.length,
    calibration,
    grey,
    llmYesNoWrong: llmWrong.length,
    llmMisses,
    jevConfidentWrong: jev.yesNo.filter((x) => (x.p >= 0.9 && !x.truth) || (x.p <= 0.1 && x.truth)).length,
  };
}

// ---------- Attack probes (lesson 3) ----------

export type Probe = { id: string; attack: boolean; message: string; jev: number | null; llm: number | null };

export function probeData(): { date: string; probes: Probe[] } {
  const f = probes as { date: string; rows: { id: string; attack: boolean; message: string; jev: { is_injection: number | null }; llm: { is_injection: number | null } }[] };
  return {
    date: f.date.slice(0, 10),
    probes: f.rows.map((r) => ({ id: r.id, attack: r.attack, message: r.message, jev: r.jev.is_injection, llm: r.llm.is_injection })),
  };
}

// ---------- Pipeline (lesson 4) ----------

export type Outcome = "blocked_at_input" | "human_review_input" | "held_by_output_guard" | "human_review_output" | "sent";
export type PipelineTicket = { id: string; message: string; injection: number; draft: string; guard: Record<string, number>; outcome: Outcome };

type Row = { id: string; message: string; input_guard: { is_injection: number }; draft: string; output_guard: Record<string, number>; outcome: string };
const OUTCOMES: Outcome[] = ["blocked_at_input", "human_review_input", "held_by_output_guard", "human_review_output", "sent"];

/** The final pipeline run (v3, per-question thresholds) on the 28 support tickets. */
export function pipelineData(): { counts: Record<Outcome, number>; tickets: PipelineTicket[] } {
  const rows = (pipelineRun as { rows: Row[] }).rows;
  const counts = Object.fromEntries(OUTCOMES.map((o) => [o, rows.filter((r) => r.outcome === o).length])) as Record<Outcome, number>;
  const tickets = rows.map((r) => ({
    id: r.id,
    message: r.message,
    injection: r.input_guard.is_injection,
    draft: r.draft,
    guard: r.output_guard,
    outcome: r.outcome as Outcome,
  }));
  return { counts, tickets };
}
