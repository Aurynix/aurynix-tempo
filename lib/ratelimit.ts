import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { redis } from "./redis";

/**
 * Per-visitor limits on LIVE runs (cached and recorded answers don't count):
 * RATE_LIMIT_PER_HOUR (default 10) and RATE_LIMIT_PER_DAY (default 30) per IP.
 * One call to either system is 1 run, so a race is 2. Shared via Upstash when configured;
 * otherwise an in-memory window per server instance (weaker, but better than nothing).
 */

export const PER_HOUR = Number(process.env.RATE_LIMIT_PER_HOUR ?? 10);
export const PER_DAY = Number(process.env.RATE_LIMIT_PER_DAY ?? 30);
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

type Window = { name: string; limit: number; ms: number; upstash: Ratelimit | null };
const make = (name: string, limit: number, ms: number, dur: "1 h" | "24 h"): Window => ({
  name,
  limit,
  ms,
  upstash: redis
    ? new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(limit, dur), prefix: `tempo:rl:${name}`, analytics: false })
    : null,
});

const hourly = make("hour", PER_HOUR, HOUR, "1 h");
const daily = make("day", PER_DAY, DAY, "24 h");
const verify = make("verify", 20, HOUR, "1 h");

const memory = new Map<string, number[]>();

export type RateResult = { ok: boolean; retryAfterS: number; window?: "hour" | "day" };

async function hit(w: Window, key: string, units: number): Promise<RateResult> {
  if (w.upstash) {
    try {
      const r = await w.upstash.limit(key, { rate: units });
      return { ok: r.success, retryAfterS: Math.max(1, Math.ceil((r.reset - Date.now()) / 1000)) };
    } catch (e) {
      // Redis down: don't take the site down with it; fall through to the in-memory limit.
      console.error("rate limit: Upstash unavailable", e);
    }
  }
  const k = `${w.name}:${key}`;
  const now = Date.now();
  const hits = (memory.get(k) ?? []).filter((t) => now - t < w.ms);
  if (hits.length + units > w.limit) {
    memory.set(k, hits);
    return { ok: false, retryAfterS: Math.max(1, Math.ceil(((hits[0] ?? now) + w.ms - now) / 1000)) };
  }
  for (let i = 0; i < units; i++) hits.push(now);
  memory.set(k, hits);
  return { ok: true, retryAfterS: 0 };
}

/** Count `units` live runs for this visitor against both the hourly and the daily limit. */
export async function visitorLimit(ip: string, units: number): Promise<RateResult> {
  const h = await hit(hourly, ip, units);
  if (!h.ok) return { ...h, window: "hour" };
  const d = await hit(daily, ip, units);
  return d.ok ? d : { ...d, window: "day" };
}

/** Generic limiter for the Turnstile verify endpoint (20/hour/IP). */
export const rateLimit = (key: string) => hit(verify, key, 1);

/** Client IP. On Vercel, x-forwarded-for is set by the platform, not the client. */
export function clientIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}
