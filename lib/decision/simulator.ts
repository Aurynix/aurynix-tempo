import "server-only";
import type { Answer, QuestionSet } from "../schemas";
import type { SimHints } from "../questions";
import { topKey } from "./http";
import type { DecisionProvider } from "./types";

// Crude keyword heuristics: the last resort when no real Jev provider answers.
// Results are flagged `simulated` and the UI labels them. Never present them as Jev output.
export const simulator = (): DecisionProvider => ({
  name: "simulator",
  model: "simulated",
  configured: true,
  local: true,
  async decide(state, questions, { simHints }) {
    return { answers: simulate(state.message, questions, simHints ?? {}), costUsd: 0 };
  },
});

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
