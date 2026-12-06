import "server-only";
import { openAICompatible, price } from "./openai-compatible";

// GEMINI_* wins; the older LLM_* names still work so existing deployments keep running.
export const gemini = () => {
  const env = process.env;
  return openAICompatible({
    name: "gemini",
    baseUrl: env.GEMINI_BASE_URL || env.LLM_BASE_URL || "https://generativelanguage.googleapis.com/v1beta/openai",
    apiKey: env.GEMINI_API_KEY || env.LLM_API_KEY,
    model: env.GEMINI_MODEL || env.LLM_MODEL,
    // Gemini 3 always thinks; "low" reduces it.
    reasoningEffort: env.GEMINI_REASONING_EFFORT || env.LLM_REASONING_EFFORT || undefined,
    price: price(env.GEMINI_PRICE_IN_PER_M || env.LLM_PRICE_IN_PER_M, env.GEMINI_PRICE_OUT_PER_M || env.LLM_PRICE_OUT_PER_M),
  });
};
