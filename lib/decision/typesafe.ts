import "server-only";
import { normalise, postJson } from "./http";
import type { DecisionProvider } from "./types";

// Jev direct from TypeSafe (or a self-hosted/Ollama endpoint with the same API).
export const typesafe = (): DecisionProvider => {
  const { S1_BASE_URL, S1_API_KEY, S1_MODEL } = process.env;
  return {
    name: "typesafe",
    model: S1_MODEL || "jev",
    configured: !!S1_BASE_URL,
    async decide(state, questions, { timeoutMs }) {
      const url = `${S1_BASE_URL!.replace(/\/$/, "")}/v1/systemone`;
      return { answers: normalise(await postJson(url, S1_API_KEY, { model: S1_MODEL, state, questions }, timeoutMs), questions) };
    },
  };
};
