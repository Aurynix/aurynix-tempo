import type { Answer, QuestionSet } from "../schemas";
import type { Provider } from "../providers/router";
import type { SimHints } from "../questions";

export type DecisionState = { message: string };

export type DecisionResult = {
  answers: Record<string, Answer>;
  /** Exact cost reported by the provider, if any; otherwise S1_PRICE_PER_CALL is used. */
  costUsd?: number | null;
};

/** One System 1 provider. Each adapter maps its own wire format to the shared Answer shape. */
export interface DecisionProvider extends Provider {
  decide(
    state: DecisionState,
    questions: QuestionSet,
    opts: { timeoutMs: number; simHints?: SimHints },
  ): Promise<DecisionResult>;
}
