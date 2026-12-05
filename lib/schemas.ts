import { z } from "zod";
import { SCENARIO_IDS } from "./questions";

export const MAX_INPUT_CHARS = 1000;

export const NoulQuestion = z.object({
  type: z.literal("noul"),
  instructions: z.string().min(1).max(200),
});

export const ChoiceQuestion = z.object({
  type: z.literal("choice"),
  instructions: z.string().min(1).max(200),
  criteria: z
    .record(z.string().min(1).max(40), z.string().max(200))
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

export const QuestionSet = z.record(z.string().min(1).max(40), Question);
export type QuestionSet = z.infer<typeof QuestionSet>;

/** Body accepted by /api/system1 and /api/system2. Questions are chosen server-side. */
export const RunRequest = z.object({
  message: z.string().trim().min(1, "Message is empty").max(MAX_INPUT_CHARS),
  scenario: z.enum(SCENARIO_IDS).default("support"),
  frontier: z.boolean().optional(),
});
export type RunRequest = z.infer<typeof RunRequest>;

/** One normalised answer, the same shape for both systems so the UI can compare. */
export type Answer =
  | { type: "noul"; p: number }
  | { type: "choice"; choice: string; confidence: number; probabilities: Record<string, number> }
  | { type: "score"; score: number; probabilities?: number[] };

export type Usage = { inputTokens: number; outputTokens: number };

export type System1Result = {
  system: 1;
  model: string;
  simulated: boolean;
  latencyMs: number;
  answers: Record<string, Answer>;
  costUsd: number | null;
};

export type System2Result = {
  system: 2;
  model: string;
  latencyMs: number;
  raw: string;
  parse: "strict" | "cleaned" | "failed";
  answers: Record<string, Answer> | null;
  usage: Usage | null;
  costUsd: number | null;
};

export type ApiError = { error: string };
