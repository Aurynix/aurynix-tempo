import type { Answer, QuestionSet } from "../schemas";
import type { Provider } from "../providers/router";
import type { SimHints } from "../questions";

export type DecisionState = { message: string };

/** One System 1 provider. Each adapter maps its own wire format to the shared Answer shape. */
export interface DecisionProvider extends Provider {
  decide(
    state: DecisionState,
    questions: QuestionSet,
    opts: { timeoutMs: number; simHints?: SimHints },
  ): Promise<Record<string, Answer>>;
}
