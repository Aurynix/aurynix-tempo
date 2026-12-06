import "server-only";
import { Redis } from "@upstash/redis";

// The Vercel Marketplace integration sets KV_REST_API_*; a direct Upstash setup uses UPSTASH_REDIS_REST_*.
const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

/** Shared across all server instances. Null when not configured: callers fall back to memory. */
export const redis: Redis | null = url && token ? new Redis({ url, token }) : null;

export const storeKind = (): "upstash" | "memory" => (redis ? "upstash" : "memory");

/** Today's date in UTC, e.g. "2026-12-06". Daily counters reset at midnight UTC. */
export const utcDay = (d = new Date()) => d.toISOString().slice(0, 10);

/** Seconds until the next midnight UTC. */
export function secondsToMidnightUtc(now = Date.now()): number {
  const next = new Date(now);
  next.setUTCHours(24, 0, 0, 0);
  return Math.max(1, Math.ceil((next.getTime() - now) / 1000));
}
