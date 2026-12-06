import { z } from "zod";
import { SCENARIO_IDS } from "./questions";

export const MAX_INPUT_CHARS = 1000;
/** Question builder limits, enforced on the server (not only in the UI). */
export const MAX_QUESTIONS = 6;

/** Names reach the model as JSON keys: keep them short and plain. */
const Name = z.string().regex(/^[a-z][a-z0-9_]{0,39}$/, "names: lowercase letters, digits and _ (max 40)");

export const NoulQuestion = z.object({
  type: z.literal("noul"),
  instructions: z.string().min(1).max(200),
});

export const ChoiceQuestion = z.object({
  type: z.literal("choice"),
  instructions: z.string().min(1).max(200),
  criteria: z
    .record(Name, z.string().max(200))
    .refine((c) => {
      const n = Object.keys(c).length;
      return n >= 2 && n <= 10;
    }, "choice needs 2–10 options"),
});

export const ScoreQuestion = z.object({
  type: z.literal("score"),
  instructions: z.string().min(1).max(200),
  criteria: z.array(z.string().min(1).max(60)).min(2).max(10),
});

export const Question = z.discriminatedUnion("type", [
  NoulQuestion,
  ChoiceQuestion,
  ScoreQuestion,
]);
export type Question = z.infer<typeof Question>;

export const QuestionSet = z
  .record(Name, Question)
  .refine((q) => {
    const n = Object.keys(q).length;
    return n >= 1 && n <= MAX_QUESTIONS;
  }, `1–${MAX_QUESTIONS} questions per request`);
export type QuestionSet = z.infer<typeof QuestionSet>;

/** Body accepted by /api/system1 and /api/system2. */
export const RunRequest = z.object({
  message: z.string().trim().min(1, "Message is empty").max(MAX_INPUT_CHARS, `Message is longer than ${MAX_INPUT_CHARS} characters`),
  scenario: z.enum(SCENARIO_IDS).default("support"),
  /** Visitor-built questions (question builder). Omitted → the scenario's own questions. */
  questions: QuestionSet.optional(),
  /** Demo: pretend the primary provider is down for this request only. */
  simulateOutage: z.boolean().optional(),
});
export type RunRequest = z.infer<typeof RunRequest>;

/** One normalised answer, the same shape for both systems so the UI can compare. */
export type Answer =
  | { type: "noul"; p: number }
  | { type: "choice"; choice: string; confidence: number; probabilities: Record<string, number> }
  | { type: "score"; score: number; probabilities?: number[] };

export type Usage = { inputTokens: number; outputTokens: number };

/** One try at one provider, in the order the router went through them. */
export type Attempt = {
  provider: string;
  ok: boolean;
  latencyMs?: number;
  error?: string;
  /** Skipped because it failed recently (circuit open). */
  skipped?: boolean;
  /** Taken down by the visitor's "simulate outage" switch. */
  simulated?: boolean;
};

/**
 * Where an answer came from: a live model call, the 24 h cache, or the recorded results that
 * are served for preset messages and whenever the site is in demo mode.
 */
export type Source = "live" | "cached" | "recorded";

/** Which provider served the answer, and whether it was a fallback. */
type Served = {
  provider: string;
  fallback: boolean;
  attempts: Attempt[];
  source?: Source;
  /** Set when a recorded answer for a different (preset) message is shown instead. */
  recordedFor?: string;
};

export type ProviderHealth = {
  provider: string;
  model: string | null;
  configured: boolean;
  local: boolean;
  status: "up" | "down" | "not_configured";
  lastError: string | null;
  lastLatencyMs: number | null;
};

export type HealthReport = {
  system1: ProviderHealth[];
  system2: ProviderHealth[];
};

export type System1Result = Served & {
  system: 1;
  model: string;
  simulated: boolean;
  latencyMs: number;
  answers: Record<string, Answer>;
  costUsd: number | null;
};

export type System2Result = Served & {
  system: 2;
  model: string;
  /** Prompt file id, e.g. "system2-classify.v1". */
  prompt: string;
  latencyMs: number;
  raw: string;
  parse: "strict" | "cleaned" | "failed";
  answers: Record<string, Answer> | null;
  usage: Usage | null;
  costUsd: number | null;
};

export type DemoReason = "kill_switch" | "daily_runs" | "daily_spend";

/** Recorded answers served in place of a live call, wrapped with why. */
export type DemoResponse<R> = { demo: DemoReason; result: R | null };

export type ApiError = {
  error: string;
  code?: "turnstile" | "rate_limit" | "too_large";
  attempts?: Attempt[];
  /** rate_limit: seconds until the visitor can run live again, and which window was hit. */
  retryAfterS?: number;
  window?: "hour" | "day";
  /** rate_limit: a recorded example answer, so the panel isn't empty. */
  example?: unknown;
};
