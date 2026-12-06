import "server-only";

/**
 * The only models the paid Vercel AI Gateway key may call. This list is the ceiling and lives in
 * code on purpose: ALLOWED_GATEWAY_MODELS can narrow it, never widen it, so a mistyped or
 * changed env var (AI_GATEWAY_LLM_MODEL, JEV_GATEWAY_MODEL) can't switch the site to an
 * expensive model. Adding a model is a code change and a review.
 */
const CEILING = ["typesafe-ai/jev", "google/gemini-2.5-flash-lite"] as const;

export function allowedGatewayModels(): string[] {
  const env = process.env.ALLOWED_GATEWAY_MODELS?.split(",").map((s) => s.trim()).filter(Boolean);
  return env?.length ? CEILING.filter((m) => env.includes(m)) : [...CEILING];
}

export const isAllowedGatewayModel = (model: string) => allowedGatewayModels().includes(model);

export class ModelNotAllowedError extends Error {
  override name = "ModelNotAllowedError";
  constructor(model: string) {
    super(`model "${model}" is not on the gateway allowlist`);
  }
}

/** Call right before any gateway request: refuses before a single byte goes over the network. */
export function assertAllowedGatewayModel(model: string): void {
  if (!isAllowedGatewayModel(model)) throw new ModelNotAllowedError(model);
}
