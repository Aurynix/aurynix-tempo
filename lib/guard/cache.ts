import "server-only";
import { createHash } from "node:crypto";
import { redis } from "../redis";

/**
 * Identical (system + scenario + message + questions) requests are answered from cache for 24 h,
 * so repeats cost nothing. Upstash when configured, otherwise memory per instance.
 */
const TTL_S = Number(process.env.CACHE_TTL_S ?? 24 * 60 * 60);
const mem = new Map<string, { exp: number; value: unknown }>();

export function cacheKey(parts: unknown): string {
  return `tempo:cache:${createHash("sha256").update(JSON.stringify(parts)).digest("base64url")}`;
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  if (redis) {
    try {
      return (await redis.get<T>(key)) ?? null;
    } catch (e) {
      console.error("cache: Upstash unavailable", e);
    }
  }
  const v = mem.get(key);
  if (!v || v.exp < Date.now()) return null;
  return v.value as T;
}

export async function cacheSet(key: string, value: unknown): Promise<void> {
  if (redis) {
    try {
      await redis.set(key, value, { ex: TTL_S });
      return;
    } catch (e) {
      console.error("cache: Upstash unavailable", e);
    }
  }
  if (mem.size > 500) mem.delete(mem.keys().next().value!);
  mem.set(key, { exp: Date.now() + TTL_S * 1000, value });
}
