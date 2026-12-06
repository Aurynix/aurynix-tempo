import "server-only";
import type { QuestionSet } from "../schemas";
import { assertAllowedGatewayModel, isAllowedGatewayModel } from "../providers/allowlist";
import { normalise, postJson, reportedCost } from "./http";
import type { DecisionProvider } from "./types";

// Jev through Vercel AI Gateway's native evaluate API (tested 2026-12-06).
// The gateway calls yes/no questions "boolean"; that difference stays inside this file.
export const vercelGateway = (): DecisionProvider => {
  const { AI_GATEWAY_API_KEY, JEV_GATEWAY_MODEL } = process.env;
  const model = JEV_GATEWAY_MODEL || "typesafe-ai/jev";
  return {
    name: "vercel-gateway",
    model,
    // A model outside the allowlist is never called: listed as not configured, and refused if called anyway.
    configured: !!AI_GATEWAY_API_KEY && isAllowedGatewayModel(model),
    async decide(state, questions, { timeoutMs }) {
      assertAllowedGatewayModel(model);
      const body = { model, state, questions: toGateway(questions) };
      const data = await postJson("https://ai-gateway.vercel.sh/v1/evaluate", AI_GATEWAY_API_KEY, body, timeoutMs);
      return { answers: normalise(data, questions), costUsd: reportedCost(data) };
    },
  };
};

function toGateway(questions: QuestionSet) {
  return Object.fromEntries(
    Object.entries(questions).map(([name, q]) => [name, q.type === "noul" ? { ...q, type: "boolean" } : q]),
  );
}
