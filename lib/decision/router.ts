import "server-only";
import type { Answer, QuestionSet } from "../schemas";
import type { SimHints } from "../questions";
import { health, providerOrder, route, type Routed } from "../providers/router";
import { openrouter } from "./openrouter";
import { simulator } from "./simulator";
import { typesafe } from "./typesafe";
import type { DecisionProvider, DecisionState } from "./types";
import { vercelGateway } from "./vercel-gateway";

const ADAPTERS: Record<string, () => DecisionProvider> = {
  "vercel-gateway": vercelGateway,
  openrouter,
  typesafe,
  simulator,
};

/** Providers in the order set by DECISION_PROVIDERS. S1_MODE=mock forces the simulator. */
export function decisionProviders(only?: string): DecisionProvider[] {
  const names = only
    ? [only]
    : process.env.S1_MODE === "mock"
      ? ["simulator"]
      : providerOrder(process.env.DECISION_PROVIDERS, "vercel-gateway,openrouter,typesafe,simulator");
  return names.filter((n) => n in ADAPTERS).map((n) => ADAPTERS[n]());
}

export const decisionHealth = () => health(1, decisionProviders());

export function decide(
  state: DecisionState,
  questions: QuestionSet,
  opts: { simHints?: SimHints; simulateOutage?: boolean; only?: string } = {},
): Promise<Routed<Record<string, Answer>>> {
  const timeoutMs = Number(process.env.S1_TIMEOUT_MS ?? 10_000);
  return route(1, decisionProviders(opts.only), (p) => p.decide(state, questions, { timeoutMs, simHints: opts.simHints }), opts);
}
