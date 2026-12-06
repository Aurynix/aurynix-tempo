import "server-only";
import { httpError } from "../providers/http-error";
import type { Answer, Question, QuestionSet } from "../schemas";

/** POST JSON with a timeout; throws on non-2xx. */
export async function postJson(url: string, apiKey: string | undefined, body: unknown, timeoutMs: number): Promise<unknown> {
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey ?? ""}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw await httpError(res);
  return res.json();
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const toNum = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

/**
 * Map a provider response onto our Answer shape. Answers may sit at the top level or under
 * `answers`, `results` or `result.answers`, keyed by question name; fields may be called
 * noul/boolean/p/probability, choice/confidence/probabilities, score.
 */
export function normalise(data: unknown, questions: QuestionSet): Record<string, Answer> {
  if (!isObj(data)) throw new Error("non-object response");
  const nested = isObj(data.result) && isObj(data.result.answers) ? data.result.answers : null;
  const root = nested ?? (isObj(data.answers) ? data.answers : isObj(data.results) ? data.results : data);
  const out: Record<string, Answer> = {};
  for (const [name, q] of Object.entries(questions)) {
    const parsed = parseOne(root[name], q);
    if (!parsed) throw new Error(`could not read answer for "${name}"`);
    out[name] = parsed;
  }
  return out;
}

function parseOne(a: unknown, q: Question): Answer | null {
  if (q.type === "noul") {
    const p = toNum(a) ?? (isObj(a) ? toNum(a.noul) ?? toNum(a.boolean) ?? toNum(a.p) ?? toNum(a.probability) : null);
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

export function topKey(probs: Record<string, number>): string | null {
  let best: string | null = null;
  for (const [k, v] of Object.entries(probs)) if (best === null || v > probs[best]) best = k;
  return best;
}
