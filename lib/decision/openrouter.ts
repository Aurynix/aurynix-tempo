import "server-only";
import { normalise, postJson } from "./http";
import type { DecisionProvider } from "./types";

// Jev through OpenRouter's System 1 endpoint. Untested here until we have a key.
export const openrouter = (): DecisionProvider => {
  const { OPENROUTER_API_KEY, OPENROUTER_JEV_MODEL } = process.env;
  return {
    name: "openrouter",
    model: OPENROUTER_JEV_MODEL || "",
    configured: !!(OPENROUTER_API_KEY && OPENROUTER_JEV_MODEL),
    async decide(state, questions, { timeoutMs }) {
      const body = { model: OPENROUTER_JEV_MODEL, state, questions };
      return { answers: normalise(await postJson("https://openrouter.ai/api/v1/systemone", OPENROUTER_API_KEY, body, timeoutMs), questions) };
    },
  };
};
