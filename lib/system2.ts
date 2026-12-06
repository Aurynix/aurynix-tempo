import "server-only";
import type { Answer, QuestionSet, System2Result } from "./schemas";
import { llmCost } from "./pricing";
import { ConfigError } from "./handler";
import { generate, llmProviders } from "./llm/router";
import * as prompt from "../prompts/system2-classify.v1";

// System 2 = "ask an LLM". This file knows nothing about Gemini or OpenRouter:
// it builds the prompt, calls the router and parses the reply.

export async function system2(
  message: string,
  questions: QuestionSet,
  role: string,
  opts: { simulateOutage?: boolean; only?: string } = {},
): Promise<System2Result> {
  if (!llmProviders(opts.only).some((p) => p.configured)) {
    throw new ConfigError("System 2 is not configured (set GEMINI_API_KEY + GEMINI_MODEL, or OPENROUTER_API_KEY + OPENROUTER_MODEL)");
  }
  const t0 = performance.now();
  const r = await generate(
    [
      { role: "system", content: renderPrompt(questions, role) },
      { role: "user", content: message },
    ],
    opts,
  );
  const { text: raw, usage } = r.result;
  const { parse, answers } = parseAnswers(raw, questions);
  return {
    system: 2,
    model: r.model,
    provider: r.provider,
    fallback: r.fallback,
    attempts: r.attempts,
    prompt: prompt.id,
    latencyMs: Math.round(performance.now() - t0),
    raw,
    parse,
    answers,
    usage,
    costUsd: r.result.costUsd ?? llmCost(usage, r.price),
  };
}

export function renderPrompt(questions: QuestionSet, role: string): string {
  const lines = Object.entries(questions).map(([name, q]) => {
    if (q.type === "noul") return `- "${name}": ${q.instructions} Answer "yes" or "no".`;
    if (q.type === "choice")
      return `- "${name}": ${q.instructions} One of: ${Object.entries(q.criteria)
        .map(([k, v]) => `"${k}" (${v})`)
        .join(", ")}.`;
    return `- "${name}": ${q.instructions} An integer 0–${q.criteria.length - 1} where ${q.criteria
      .map((c, i) => `${i}=${c}`)
      .join(", ")}.`;
  });
  return prompt.template.replace("{{role}}", role).replace("{{questions}}", lines.join("\n"));
}

/** Strict JSON first; then a lenient pass that strips code fences / surrounding prose. */
function parseAnswers(
  raw: string,
  questions: QuestionSet,
): { parse: System2Result["parse"]; answers: Record<string, Answer> | null } {
  const strict = tryJson(raw.trim());
  if (strict) {
    const a = toAnswers(strict, questions);
    if (a) return { parse: "strict", answers: a };
  }
  const match = raw.match(/\{[\s\S]*\}/);
  const loose = match ? tryJson(match[0]) : null;
  if (loose) {
    const a = toAnswers(loose, questions);
    if (a) return { parse: "cleaned", answers: a };
  }
  return { parse: "failed", answers: null };
}

function tryJson(s: string): Record<string, unknown> | null {
  try {
    const v = JSON.parse(s);
    return typeof v === "object" && v && !Array.isArray(v) ? v : null;
  } catch {
    return null;
  }
}

/** LLMs give hard answers, so probabilities are 0/1: that's the point of the comparison. */
function toAnswers(obj: Record<string, unknown>, questions: QuestionSet): Record<string, Answer> | null {
  const out: Record<string, Answer> = {};
  for (const [name, q] of Object.entries(questions)) {
    const v = obj[name];
    if (q.type === "noul") {
      const s = String(v).toLowerCase();
      if (s !== "yes" && s !== "no" && s !== "true" && s !== "false") return null;
      out[name] = { type: "noul", p: s === "yes" || s === "true" ? 1 : 0 };
    } else if (q.type === "choice") {
      const s = String(v);
      if (!(s in q.criteria)) return null;
      const probabilities = Object.fromEntries(Object.keys(q.criteria).map((k) => [k, k === s ? 1 : 0]));
      out[name] = { type: "choice", choice: s, confidence: 1, probabilities };
    } else {
      const n = Number(v);
      if (!Number.isInteger(n) || n < 0 || n >= q.criteria.length) return null;
      out[name] = { type: "score", score: n };
    }
  }
  return out;
}
