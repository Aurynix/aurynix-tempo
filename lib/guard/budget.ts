import "server-only";
import { redis, secondsToMidnightUtc, storeKind, utcDay } from "../redis";

/**
 * Site-wide spending protection, shared by every visitor:
 *   - LIVE_MODE=off            kill switch: no paid calls at all
 *   - DAILY_LIVE_RUN_CAP=500   live runs per UTC day, all visitors together
 *   - DAILY_SPEND_CAP_USD=0.10 real cost reported by the gateway, per UTC day
 * When any of them trips, the site serves recorded results ("demo mode") until midnight UTC.
 *
 * Counters live in Upstash so all instances share them. Without Upstash each instance keeps
 * its own counters, which multiplies the caps by the number of instances: set Upstash up.
 */

import type { DemoReason } from "../schemas";
export type { DemoReason };

const num = (v: string | undefined, d: number) => (v?.trim() && Number.isFinite(Number(v)) ? Number(v) : d);
export const caps = () => ({
  runs: num(process.env.DAILY_LIVE_RUN_CAP, 500),
  spendUsd: num(process.env.DAILY_SPEND_CAP_USD, 0.1),
});
export const liveMode = () => (process.env.LIVE_MODE ?? "on").trim().toLowerCase() !== "off";

const TTL_S = 2 * 24 * 60 * 60;
const keys = (day = utcDay()) => ({ runs: `tempo:day:${day}:runs`, spend: `tempo:day:${day}:spend` });

// In-memory fallback (per instance).
const mem = { day: "", runs: 0, spend: 0 };
function memToday() {
  if (mem.day !== utcDay()) Object.assign(mem, { day: utcDay(), runs: 0, spend: 0 });
  return mem;
}

export async function today(): Promise<{ runs: number; spendUsd: number }> {
  if (redis) {
    try {
      const k = keys();
      const [runs, spend] = await redis.mget<[number | string | null, number | string | null]>(k.runs, k.spend);
      return { runs: Number(runs ?? 0), spendUsd: Number(spend ?? 0) };
    } catch (e) {
      console.error("budget: Upstash unavailable", e);
    }
  }
  const m = memToday();
  return { runs: m.runs, spendUsd: m.spend };
}

/** Why the site is in demo mode right now, or null when live calls are allowed. */
export async function demoReason(): Promise<DemoReason | null> {
  if (!liveMode()) return "kill_switch";
  const t = await today();
  const c = caps();
  if (t.runs >= c.runs) return "daily_runs";
  if (t.spendUsd >= c.spendUsd) return "daily_spend";
  return null;
}

/**
 * Atomically count `units` live runs against today's cap. Returns false (and the call must not
 * be made) when this would go over. Checked again after demoReason() because two visitors can
 * pass that check at the same moment; the increment is what actually decides.
 */
export async function reserveRuns(units: number): Promise<boolean> {
  const cap = caps().runs;
  if (redis) {
    try {
      const k = keys().runs;
      const [n] = await redis.pipeline().incrby(k, units).expire(k, TTL_S).exec<[number, number]>();
      return n <= cap;
    } catch (e) {
      console.error("budget: Upstash unavailable", e);
    }
  }
  const m = memToday();
  if (m.runs + units > cap) {
    m.runs = cap;
    return false;
  }
  m.runs += units;
  return true;
}

/** Add the real cost of a finished call to today's spend. */
export async function recordSpend(usd: number): Promise<void> {
  if (!(usd > 0)) return;
  if (redis) {
    try {
      const k = keys().spend;
      await redis.pipeline().incrbyfloat(k, usd).expire(k, TTL_S).exec();
      return;
    } catch (e) {
      console.error("budget: Upstash unavailable", e);
    }
  }
  memToday().spend += usd;
}

export type UsageReport = {
  liveMode: boolean;
  demo: DemoReason | null;
  today: { runs: number; spendUsd: number };
  caps: { runs: number; spendUsd: number };
  perVisitor: { hour: number; day: number };
  store: "upstash" | "memory";
  resetsInS: number;
};

export async function usage(perVisitor: { hour: number; day: number }): Promise<UsageReport> {
  const t = await today();
  const c = caps();
  const demo = !liveMode() ? "kill_switch" : t.runs >= c.runs ? "daily_runs" : t.spendUsd >= c.spendUsd ? "daily_spend" : null;
  return {
    liveMode: liveMode(),
    demo,
    today: { runs: t.runs, spendUsd: Number(t.spendUsd.toFixed(6)) },
    caps: c,
    perVisitor,
    store: storeKind(),
    resetsInS: secondsToMidnightUtc(),
  };
}
