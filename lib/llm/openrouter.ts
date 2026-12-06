import "server-only";
import { openAICompatible, price } from "./openai-compatible";

export const openrouter = () => {
  const env = process.env;
  return openAICompatible({
    name: "openrouter",
    baseUrl: "https://openrouter.ai/api/v1",
    apiKey: env.OPENROUTER_API_KEY,
    model: env.OPENROUTER_MODEL,
    // ":free" models and the openrouter/free router cost nothing.
    price: isFree(env.OPENROUTER_MODEL)
      ? { inPerM: 0, outPerM: 0 }
      : price(env.OPENROUTER_PRICE_IN_PER_M, env.OPENROUTER_PRICE_OUT_PER_M),
    headers: { "X-Title": "Aurynix Tempo" },
  });
};

const isFree = (model: string | undefined) => !!model && (model.endsWith(":free") || model === "openrouter/free");
