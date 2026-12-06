import "server-only";
import { redis, utcDay } from "../redis";

/**
 * One line per answered run (provider, model, cost, cached/recorded/live), kept 30 days in Upstash
 * as one list per UTC day. No message text and no IPs: only what's needed to audit spending.
 */
export type CallLog = {
  t: string;
  system: 1 | 2;
  scenario: string;
  provider: string;
  model: string;
  costUsd: number;
  source: "live" | "cached" | "recorded";
  latencyMs: number;
};

const RETENTION_S = 30 * 24 * 60 * 60;
const MAX_PER_DAY = 10_000;

export async function logCall(entry: Omit<CallLog, "t">): Promise<void> {
  const line: CallLog = { t: new Date().toISOString(), ...entry };
  if (!redis) {
    console.log("call", JSON.stringify(line));
    return;
  }
  try {
    const k = `tempo:log:${utcDay()}`;
    await redis.pipeline().lpush(k, JSON.stringify(line)).ltrim(k, 0, MAX_PER_DAY - 1).expire(k, RETENTION_S).exec();
  } catch (e) {
    console.error("call log: Upstash unavailable", e, line);
  }
}
