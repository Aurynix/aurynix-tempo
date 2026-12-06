import "server-only";
import { openAICompatible, price } from "./openai-compatible";

export const openrouter = () => {
  const env = process.env;
  return openAICompatible({
    name: "openrouter",
    baseUrl: "https://openrouter.ai/api/v1",
    apiKey: env.OPENROUTER_API_KEY,
    model: env.OPENROUTER_MODEL,
    price: price(env.OPENROUTER_PRICE_IN_PER_M, env.OPENROUTER_PRICE_OUT_PER_M),
    headers: { "X-Title": "Aurynix Tempo" },
  });
};
