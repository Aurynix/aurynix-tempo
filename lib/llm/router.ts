import "server-only";
import { providerOrder, route, health, type Routed } from "../providers/router";
import { gemini } from "./gemini";
import { openrouter } from "./openrouter";
import { vercelGateway } from "./vercel-gateway";
import type { LLMProvider, LLMResult, Message } from "./types";

export const MAX_TOKENS = 300;

const ADAPTERS: Record<string, () => LLMProvider> = { "vercel-gateway": vercelGateway, gemini, openrouter };

/** Providers in the order set by LLM_PROVIDERS (unknown names are ignored). */
export function llmProviders(only?: string): LLMProvider[] {
  const names = only ? [only] : providerOrder(process.env.LLM_PROVIDERS, "vercel-gateway,gemini,openrouter");
  return names.filter((n) => n in ADAPTERS).map((n) => ADAPTERS[n]());
}

export const llmHealth = () => health(2, llmProviders());

export function generate(
  messages: Message[],
  opts: { simulateOutage?: boolean; only?: string } = {},
): Promise<Routed<LLMResult> & { price: LLMProvider["price"] }> {
  // Hard cap 300: a classification answer is ~40 tokens, a support draft ~120. The env can only lower it.
  const maxTokens = Math.min(Number(process.env.LLM_MAX_TOKENS) || MAX_TOKENS, MAX_TOKENS);
  // Per attempt: a stuck provider costs at most 15 s before the next one is tried.
  const timeoutMs = Number(process.env.LLM_TIMEOUT_MS ?? 15_000);
  const providers = llmProviders(opts.only);
  return route(2, providers, (p) => p.generate(messages, { maxTokens, timeoutMs }), opts).then((r) => ({
    ...r,
    price: providers.find((p) => p.name === r.provider)?.price ?? null,
  }));
}
