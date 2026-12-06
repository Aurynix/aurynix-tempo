import "server-only";
import { assertAllowedGatewayModel, isAllowedGatewayModel } from "../providers/allowlist";
import { openAICompatible, price } from "./openai-compatible";
import type { LLMProvider } from "./types";

// A fast, cheap LLM through Vercel AI Gateway (same key as Jev). The gateway reports
// the exact cost of each call, so no price env vars are needed.
// gemini-2.5-flash-lite doesn't think unless asked to, so no reasoning_effort is sent:
// sending "low" would turn thinking ON and cost more. AI_GATEWAY_REASONING_EFFORT can set one
// for a model that thinks by default.
export const vercelGateway = (): LLMProvider => {
  const env = process.env;
  const model = env.AI_GATEWAY_LLM_MODEL || "google/gemini-2.5-flash-lite";
  const inner = openAICompatible({
    name: "vercel-gateway",
    baseUrl: "https://ai-gateway.vercel.sh/v1",
    apiKey: env.AI_GATEWAY_API_KEY,
    model,
    reasoningEffort: env.AI_GATEWAY_REASONING_EFFORT || undefined,
    price: price(env.AI_GATEWAY_LLM_PRICE_IN_PER_M, env.AI_GATEWAY_LLM_PRICE_OUT_PER_M),
  });
  return {
    ...inner,
    // A model outside the allowlist is never called: listed as not configured, and refused if called anyway.
    configured: inner.configured && isAllowedGatewayModel(model),
    generate(messages, opts) {
      assertAllowedGatewayModel(model);
      return inner.generate(messages, opts);
    },
  };
};
