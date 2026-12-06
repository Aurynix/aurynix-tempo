import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

/**
 * 20 runs per hour per IP, per system (RATE_LIMIT_PER_HOUR to change).
 * Uses Upstash Redis when configured (shared across all server instances). Without it,
 * falls back to an in-memory window per instance: weaker, but better than nothing.
 */

const LIMIT = Number(process.env.RATE_LIMIT_PER_HOUR ?? 20);
const WINDOW_MS = 60 * 60 * 1000;

// The Vercel Marketplace integration sets KV_REST_API_*; a direct Upstash setup uses UPSTASH_REDIS_REST_*.
const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

const upstash =
  url && token
    ? new Ratelimit({
        redis: new Redis({ url, token }),
        limiter: Ratelimit.slidingWindow(LIMIT, "1 h"),
        prefix: "tempo:rl",
        analytics: false,
      })
    : null;

const memory = new Map<string, number[]>();

export type RateResult = { ok: boolean; retryAfterS: number };

export async function rateLimit(key: string): Promise<RateResult> {
  if (upstash) {
    try {
      const r = await upstash.limit(key);
      return { ok: r.success, retryAfterS: Math.max(1, Math.ceil((r.reset - Date.now()) / 1000)) };
    } catch (e) {
      // Redis down: don't take the site down with it; fall through to the in-memory limit.
      console.error("rate limit: Upstash unavailable", e);
    }
  }
  const now = Date.now();
  const hits = (memory.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (hits.length >= LIMIT) {
    memory.set(key, hits);
    return { ok: false, retryAfterS: Math.ceil((hits[0] + WINDOW_MS - now) / 1000) };
  }
  hits.push(now);
  memory.set(key, hits);
  return { ok: true, retryAfterS: 0 };
}

/** Client IP. On Vercel, x-forwarded-for is set by the platform, not the client. */
export function clientIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}
