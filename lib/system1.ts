import "server-only";
import type { QuestionSet, System1Result } from "./schemas";
import { s1Cost } from "./pricing";
import type { SimHints } from "./questions";
import { decide } from "./decision/router";

// System 1 = "ask a decision model". This file knows nothing about Vercel, OpenRouter
// or TypeSafe: the router picks a provider and falls back down the list, ending at
// the simulator. A simulated answer is always flagged, never passed off as Jev.

export async function system1(
  message: string,
  questions: QuestionSet,
  simHints: SimHints = {},
  opts: { simulateOutage?: boolean; only?: string } = {},
): Promise<System1Result> {
  const t0 = performance.now();
  const r = await decide({ message }, questions, { ...opts, simHints });
  const simulated = r.provider === "simulator";
  return {
    system: 1,
    model: r.model,
    provider: r.provider,
    fallback: r.fallback,
    attempts: r.attempts,
    simulated,
    latencyMs: Math.round(performance.now() - t0),
    answers: r.result.answers,
    costUsd: r.result.costUsd ?? s1Cost(),
  };
}
