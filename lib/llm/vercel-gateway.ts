import "server-only";
import { openAICompatible, price } from "./openai-compatible";

// A fast, cheap LLM through Vercel AI Gateway (same key as Jev). The gateway reports
// the exact cost of each call, so no price env vars are needed.
export const vercelGateway = () => {
  const env = process.env;
  return openAICompatible({
    name: "vercel-gateway",
    baseUrl: "https://ai-gateway.vercel.sh/v1",
    apiKey: env.AI_GATEWAY_API_KEY,
    model: env.AI_GATEWAY_LLM_MODEL || "google/gemini-2.5-flash-lite",
    price: price(env.AI_GATEWAY_LLM_PRICE_IN_PER_M, env.AI_GATEWAY_LLM_PRICE_OUT_PER_M),
  });
};
