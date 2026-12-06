import "server-only";
import { providerOrder, route, health, type Routed } from "../providers/router";
import { gemini } from "./gemini";
import { openrouter } from "./openrouter";
import type { LLMProvider, LLMResult, Message } from "./types";

const ADAPTERS: Record<string, () => LLMProvider> = { gemini, openrouter };

/** Providers in the order set by LLM_PROVIDERS (unknown names are ignored). */
export function llmProviders(only?: string): LLMProvider[] {
  const names = only ? [only] : providerOrder(process.env.LLM_PROVIDERS, "gemini,openrouter");
  return names.filter((n) => n in ADAPTERS).map((n) => ADAPTERS[n]());
}

export const llmHealth = () => health(2, llmProviders());

export function generate(
  messages: Message[],
  opts: { simulateOutage?: boolean; only?: string } = {},
): Promise<Routed<LLMResult> & { price: LLMProvider["price"] }> {
  const maxTokens = Math.min(Number(process.env.LLM_MAX_TOKENS ?? 1000), 2000);
  const timeoutMs = Number(process.env.LLM_TIMEOUT_MS ?? 40_000);
  const providers = llmProviders(opts.only);
  return route(2, providers, (p) => p.generate(messages, { maxTokens, timeoutMs }), opts).then((r) => ({
    ...r,
    price: providers.find((p) => p.name === r.provider)?.price ?? null,
  }));
}
