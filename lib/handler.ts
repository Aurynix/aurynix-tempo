import "server-only";
import { cacheGet, cacheKey, cacheSet } from "./guard/cache";
import { logCall } from "./guard/calllog";
import { demoReason, recordSpend, reserveRuns } from "./guard/budget";
import { recordedExact, recordedExample } from "./guard/recorded";
import { clientIp, visitorLimit } from "./ratelimit";
import { RunRequest, type Attempt, type DemoResponse, type System1Result, type System2Result } from "./schemas";
import { hasValidCookie, turnstileEnabled } from "./turnstile";

/** Missing/invalid server config: safe to show the message to the visitor. */
export class ConfigError extends Error {
  override name = "ConfigError";
}

type Result = System1Result | System2Result;

/** Bodies are a message (≤ 1,000 chars) plus at most 6 small questions: anything bigger is refused unread. */
const MAX_BODY_BYTES = 16 * 1024;

/**
 * Every live model call goes through here, in this order (cheapest checks first):
 *   1. size + schema           (free)        → 413 / 400
 *   2. recorded preset / cache (no model)    → answer at $0
 *   3. demo mode               (kill switch, daily run cap, daily spend cap) → recorded answer
 *   4. Turnstile cookie        (free)        → 403
 *   5. visitor limit           (10/h, 30/day per IP) → 429 + recorded example
 *   6. daily run reservation   (atomic)      → recorded answer if it just tipped over
 *   7. the model call; then spend, call log, cache
 *
 * `units` is how many runs one request counts as (a pipeline run would be 3).
 */
export function runHandler<R extends Result>(
  system: 1 | 2,
  run: (req: RunRequest) => Promise<R>,
  { units = 1 }: { units?: number } = {},
) {
  return async function POST(request: Request): Promise<Response> {
    if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
      return Response.json({ error: "Request is too large.", code: "too_large" }, { status: 413 });
    }
    let text: string;
    try {
      text = await request.text();
    } catch {
      return Response.json({ error: "Body must be JSON" }, { status: 400 });
    }
    if (text.length > MAX_BODY_BYTES) {
      return Response.json({ error: "Request is too large.", code: "too_large" }, { status: 413 });
    }
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      return Response.json({ error: "Body must be JSON" }, { status: 400 });
    }
    const parsed = RunRequest.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }
    const req = parsed.data;
    const custom = !!req.questions;

    // 2. Preset sample messages are always answered from the recording; repeats from the cache.
    //    The outage demo is the exception: it needs a live call to show the fallback.
    const key = cacheKey({ v: 1, system, scenario: req.scenario, message: req.message, questions: req.questions ?? null });
    if (!req.simulateOutage) {
      const preset = custom ? null : recordedExact(system, req.scenario, req.message);
      if (preset) return serve({ ...preset, source: "recorded", costUsd: 0 } as R, "recorded");
      const hit = await cacheGet<R>(key);
      if (hit) return serve({ ...hit, source: "cached", costUsd: 0 }, "cached");
    }

    // 3. Demo mode: nothing paid is called until midnight UTC (or until LIVE_MODE is back on).
    const demo = await demoReason();
    if (demo) return demoResponse(demo);

    // 4. Human check before the first live run of a session.
    if (turnstileEnabled() && !hasValidCookie(request)) {
      return Response.json({ error: "Please complete the human check first.", code: "turnstile" }, { status: 403 });
    }

    // 5. Per-visitor limit.
    const rl = await visitorLimit(clientIp(request), units);
    if (!rl.ok) {
      const example = custom ? null : recordedExample(system, req.scenario, req.message);
      return Response.json(
        {
          error: `Live run limit reached. Try again in ${Math.ceil(rl.retryAfterS / 60)} min.`,
          code: "rate_limit",
          retryAfterS: rl.retryAfterS,
          window: rl.window,
          example: example && { ...example, source: "recorded", costUsd: 0 },
        },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterS) } },
      );
    }

    // 6. Site-wide daily cap: the increment decides, so parallel visitors can't overshoot it.
    if (!(await reserveRuns(units))) return demoResponse("daily_runs");

    // 7. Live call.
    try {
      const result = { ...(await run(req)), source: "live" as const };
      // Unknown cost on the paid gateway: count a pessimistic estimate rather than zero.
      const cost = result.costUsd ?? (result.provider === "vercel-gateway" ? 0.0001 : 0);
      await Promise.all([
        recordSpend(cost),
        log(result, "live", cost),
        // Don't cache simulator stand-ins, failed parses or outage demos: the next run should be real.
        cacheable(result, req.simulateOutage) ? cacheSet(key, result) : null,
      ]);
      return Response.json(result);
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

    async function serve(result: R, source: "recorded" | "cached") {
      await log(result, source, 0);
      return Response.json(result);
    }

    function demoResponse(reason: NonNullable<Awaited<ReturnType<typeof demoReason>>>) {
      const example = custom ? null : recordedExample(system, req.scenario, req.message);
      const payload: DemoResponse<Result> = {
        demo: reason,
        result: example && ({ ...example, source: "recorded", costUsd: 0 } as Result),
      };
      return Response.json(payload);
    }

    function log(r: Result, source: "live" | "cached" | "recorded", costUsd: number) {
      return logCall({ system, scenario: req.scenario, provider: r.provider, model: r.model, costUsd, source, latencyMs: r.latencyMs });
    }
  };
}

function cacheable(r: Result, simulateOutage?: boolean): boolean {
  if (simulateOutage) return false;
  if (r.system === 1) return !r.simulated;
  return r.parse !== "failed";
}
