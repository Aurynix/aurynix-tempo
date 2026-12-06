import "server-only";
import type { QuestionSet } from "../schemas";
import { normalise, postJson } from "./http";
import type { DecisionProvider } from "./types";

// Jev through Vercel AI Gateway's native evaluate API. Untested here until we have a key.
// The gateway calls yes/no questions "boolean"; that difference stays inside this file.
export const vercelGateway = (): DecisionProvider => {
  const { AI_GATEWAY_API_KEY, JEV_GATEWAY_MODEL } = process.env;
  const model = JEV_GATEWAY_MODEL || "typesafe-ai/jev";
  return {
    name: "vercel-gateway",
    model,
    configured: !!AI_GATEWAY_API_KEY,
    async decide(state, questions, { timeoutMs }) {
      const body = { model, state, questions: toGateway(questions) };
      return normalise(await postJson("https://ai-gateway.vercel.sh/v1/evaluate", AI_GATEWAY_API_KEY, body, timeoutMs), questions);
    },
  };
};

function toGateway(questions: QuestionSet) {
  return Object.fromEntries(
    Object.entries(questions).map(([name, q]) => [name, q.type === "noul" ? { ...q, type: "boolean" } : q]),
  );
}
