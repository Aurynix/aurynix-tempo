import "server-only";
import { RunRequest, type Attempt } from "./schemas";
import { clientIp, rateLimit } from "./ratelimit";
import { hasValidCookie, turnstileEnabled } from "./turnstile";

/** Missing/invalid server config: safe to show the message to the visitor. */
export class ConfigError extends Error {
  override name = "ConfigError";
}

/** Shared POST wrapper: zod-validate the body, run, and turn failures into friendly JSON. */
export function runHandler<T>(system: "s1" | "s2", run: (req: RunRequest) => Promise<T>) {
  return async function POST(request: Request): Promise<Response> {
    // Bot check first (free), then the rate limit (one Redis call), then the model.
    if (turnstileEnabled() && !hasValidCookie(request)) {
      return Response.json({ error: "Please complete the human check first.", code: "turnstile" }, { status: 403 });
    }
    const rl = await rateLimit(`${system}:${clientIp(request)}`);
    if (!rl.ok) {
      const minutes = Math.ceil(rl.retryAfterS / 60);
      return Response.json(
        { error: `Rate limit reached (${process.env.RATE_LIMIT_PER_HOUR ?? 20} runs per hour). Try again in ${minutes} min.`, code: "rate_limit" },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterS) } },
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: "Body must be JSON" }, { status: 400 });
    }
    const parsed = RunRequest.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }
    try {
      return Response.json(await run(parsed.data));
    } catch (err) {
      console.error(err);
      if (err instanceof Error && err.name === "ConfigError") {
        return Response.json({ error: err.message }, { status: 503 });
      }
      if (err instanceof Error && err.name === "AllProvidersFailedError") {
        const attempts = (err as Error & { attempts: Attempt[] }).attempts;
        return Response.json({ error: "Every model provider is unavailable right now.", attempts }, { status: 502 });
      }
      const timeout = err instanceof Error && err.name === "TimeoutError";
      return Response.json(
        { error: timeout ? "The model took too long to answer." : "The model provider is unavailable right now." },
        { status: 502 },
      );
    }
  };
}
