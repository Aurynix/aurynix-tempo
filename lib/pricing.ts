import "server-only";
import type { Usage } from "./schemas";

// Prices come from env so they're easy to keep current. Unset → cost shows as unknown.
function num(v: string | undefined): number | null {
  if (v === undefined || v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/** LLM cost from token usage, using USD per 1M tokens. */
export function llmCost(usage: Usage | null, frontier: boolean): number | null {
  if (!usage) return null;
  const inP = num(frontier ? process.env.LLM_FRONTIER_PRICE_IN_PER_M : process.env.LLM_PRICE_IN_PER_M);
  const outP = num(frontier ? process.env.LLM_FRONTIER_PRICE_OUT_PER_M : process.env.LLM_PRICE_OUT_PER_M);
  if (inP === null || outP === null) return null;
  return (usage.inputTokens * inP + usage.outputTokens * outP) / 1_000_000;
}

/** System 1 cost per call (flat). */
export function s1Cost(): number | null {
  return num(process.env.S1_PRICE_PER_CALL);
}
