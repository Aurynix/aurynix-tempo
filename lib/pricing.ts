import "server-only";
import type { Usage } from "./schemas";

// Prices come from env so they're easy to keep current. Unset → cost shows as unknown.

/** LLM cost from token usage and the serving provider's USD-per-1M-token prices. */
export function llmCost(usage: Usage | null, price: { inPerM: number; outPerM: number } | null): number | null {
  if (!usage || !price) return null;
  return (usage.inputTokens * price.inPerM + usage.outputTokens * price.outPerM) / 1_000_000;
}

/** System 1 cost per call (flat). */
export function s1Cost(): number | null {
  const v = process.env.S1_PRICE_PER_CALL;
  if (v === undefined || v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}
