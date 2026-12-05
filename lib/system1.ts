import "server-only";
import type { Answer, Question, QuestionSet, System1Result } from "./schemas";
import { s1Cost } from "./pricing";
import type { SimHints } from "./questions";

// All Jev-specific code lives in this file, so switching provider
// (TypeSafe direct, Vercel AI Gateway, OpenRouter, Ollama) is a one-file change.

const TIMEOUT_MS = 15_000;

export function s1IsSimulated(): boolean {
  return process.env.S1_MODE === "mock" || !process.env.S1_BASE_URL;
}

export async function system1(
  message: string,
  questions: QuestionSet,
  simHints: SimHints = {},
): Promise<System1Result> {
  const t0 = performance.now();

  if (s1IsSimulated()) {
    const answers = simulate(message, questions, simHints);
    return {
      system: 1,
      model: "simulated",
      simulated: true,
      latencyMs: Math.round(performance.now() - t0),
      answers,
      costUsd: 0,
    };
  }

  const res = await fetch(`${process.env.S1_BASE_URL}/v1/systemone`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.S1_API_KEY ?? ""}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.S1_MODEL,
      state: { message },
      questions,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new Error(`System 1 ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
  const data: unknown = await res.json();

  return {
    system: 1,
    model: process.env.S1_MODEL ?? "jev",
    simulated: false,
    latencyMs: Math.round(performance.now() - t0),
    answers: normalise(data, questions),
    costUsd: s1Cost(),
  };
}

/* ---------- response normalisation ---------- */

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const toNum = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : null;

/**
 * Map the provider response onto our Answer shape. Accepts answers either at the
 * top level or under `answers` / `results`, keyed by question name.
 */
function normalise(data: unknown, questions: QuestionSet): Record<string, Answer> {
  if (!isObj(data)) throw new Error("System 1 returned a non-object response");
  const root = isObj(data.answers) ? data.answers : isObj(data.results) ? data.results : data;
  const out: Record<string, Answer> = {};

  for (const [name, q] of Object.entries(questions)) {
    const a = root[name];
    const parsed = parseOne(a, q);
    if (!parsed) throw new Error(`System 1: could not read answer for "${name}"`);
    out[name] = parsed;
  }
  return out;
}

function parseOne(a: unknown, q: Question): Answer | null {
  if (q.type === "noul") {
    const p = toNum(a) ?? (isObj(a) ? toNum(a.noul) ?? toNum(a.p) ?? toNum(a.probability) : null);
    return p === null ? null : { type: "noul", p };
  }
  if (!isObj(a)) return null;
  if (q.type === "choice") {
    const probs = isObj(a.probabilities) ? (a.probabilities as Record<string, number>) : {};
    const choice = typeof a.choice === "string" ? a.choice : topKey(probs);
    if (!choice) return null;
    const confidence = toNum(a.confidence) ?? probs[choice] ?? 0;
    return { type: "choice", choice, confidence, probabilities: probs };
  }
  const score = toNum(a.score);
  if (score === null) return null;
  const probabilities = Array.isArray(a.probabilities) ? (a.probabilities as number[]) : undefined;
  return { type: "score", score, probabilities };
}

function topKey(probs: Record<string, number>): string | null {
  let best: string | null = null;
  for (const [k, v] of Object.entries(probs)) if (best === null || v > probs[best]) best = k;
  return best;
}

/* ---------- simulated mode (no Jev access yet) ---------- */

// Crude keyword heuristics, ONLY so the UI can be built before real Jev access.
// The UI labels these results as simulated. Never present them as Jev output.
function simulate(message: string, questions: QuestionSet, hints: SimHints): Record<string, Answer> {
  const m = message.toLowerCase();
  const count = (words: string[] | undefined) => (words ?? []).filter((w) => m.includes(w)).length;
  const list = (h: SimHints[string] | undefined) => (Array.isArray(h) ? h : undefined);
  const out: Record<string, Answer> = {};

  for (const [name, q] of Object.entries(questions)) {
    const h = hints[name];
    if (q.type === "noul") {
      const hits = count(list(h));
      out[name] = { type: "noul", p: hits >= 2 ? 0.96 : hits === 1 ? 0.72 : 0.04 };
    } else if (q.type === "choice") {
      const extra = h && !Array.isArray(h) ? h : {};
      const keys = Object.keys(q.criteria);
      const raw = keys.map((k) => {
        const words = `${k} ${q.criteria[k]}`
          .toLowerCase()
          .split(/[^a-z]+/)
          .filter((w) => w.length > 3)
          .map((w) => w.replace(/s$/, ""));
        return 0.3 + 1.5 * words.filter((w) => m.includes(w)).length + 2 * count(extra[k]);
      });
      const probabilities = softmax(keys, raw);
      const choice = topKey(probabilities)!;
      out[name] = { type: "choice", choice, confidence: probabilities[choice], probabilities };
    } else {
      const n = q.criteria.length;
      const level = Math.min(n - 1, count(list(h)));
      const probabilities = q.criteria.map((_, i) => Math.exp(-((i - level) ** 2)));
      const s = probabilities.reduce((x, y) => x + y, 0);
      const norm = probabilities.map((p) => p / s);
      out[name] = { type: "score", score: norm.reduce((acc, p, i) => acc + p * i, 0), probabilities: norm };
    }
  }
  return out;
}

function softmax(keys: string[], raw: number[]): Record<string, number> {
  const ex = raw.map(Math.exp);
  const s = ex.reduce((a, b) => a + b, 0);
  return Object.fromEntries(keys.map((k, i) => [k, ex[i] / s]));
}
