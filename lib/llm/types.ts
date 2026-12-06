import type { Usage } from "../schemas";
import type { Provider } from "../providers/router";

export type Message = { role: "system" | "user" | "assistant"; content: string };

export type LLMResult = {
  text: string;
  usage: Usage | null;
  /** Exact cost if the provider reports it (Vercel AI Gateway, OpenRouter). */
  costUsd?: number | null;
};

/** One System 2 provider. The app only ever calls generate(); it never sees a provider SDK. */
export interface LLMProvider extends Provider {
  /** USD per 1M tokens, if set in env. */
  price: { inPerM: number; outPerM: number } | null;
  generate(messages: Message[], opts: { maxTokens: number; timeoutMs: number }): Promise<LLMResult>;
}
