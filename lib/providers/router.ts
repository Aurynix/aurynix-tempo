import "server-only";
import type { Attempt, ProviderHealth } from "../schemas";

/**
 * Shared fallback router for both systems: try providers in order, skip ones that
 * failed recently (circuit breaker), and report every attempt so the UI can show
 * which provider answered and which were down.
 *
 * Circuit state lives in memory, so each server instance keeps its own view.
 * That is enough to stop hammering a provider that is down; it is not shared state.
 */

const OPEN_MS = Number(process.env.CIRCUIT_OPEN_MS ?? 60_000);

type State = { openUntil: number; lastError?: string; lastLatencyMs?: number; lastOkAt?: number };
const circuits = new Map<string, State>();

const key = (system: 1 | 2, name: string) => `${system}:${name}`;

export function isCircuitOpen(system: 1 | 2, name: string): boolean {
  return (circuits.get(key(system, name))?.openUntil ?? 0) > Date.now();
}

function markHealthy(system: 1 | 2, name: string, latencyMs: number) {
  circuits.set(key(system, name), { openUntil: 0, lastLatencyMs: latencyMs, lastOkAt: Date.now() });
}

function markFailed(system: 1 | 2, name: string, error: string) {
  const prev = circuits.get(key(system, name));
  circuits.set(key(system, name), { ...prev, openUntil: Date.now() + OPEN_MS, lastError: error });
}

export interface Provider {
  name: string;
  /** Model id shown to visitors, e.g. "gemini-3.8-flash". */
  model: string;
  /** False when its env vars are missing: listed in /api/health, never called. */
  configured: boolean;
  /** Local fallback (the simulator): never taken down by "simulate outage". */
  local?: boolean;
}

export class AllProvidersFailedError extends Error {
  override name = "AllProvidersFailedError";
  constructor(public attempts: Attempt[]) {
    super(`All providers failed: ${attempts.map((a) => `${a.provider}: ${a.error}`).join(" | ")}`);
  }
}

export type Routed<R> = { result: R; provider: string; model: string; fallback: boolean; attempts: Attempt[] };

export async function route<P extends Provider, R>(
  system: 1 | 2,
  providers: P[],
  call: (p: P) => Promise<R>,
  opts: { simulateOutage?: boolean } = {},
): Promise<Routed<R>> {
  const ready = providers.filter((p) => p.configured);
  // Visitor-triggered demo: pretend the first remote provider is down, for this request only.
  // It never touches the shared circuit state, so one visitor can't break the site for others.
  const remote = ready.filter((p) => !p.local);
  const down = opts.simulateOutage && ready.length > 1 && remote.length > 0 ? remote[0].name : null;

  // If every circuit is open, try them all anyway: a possibly-down provider beats a certain error.
  const healthy = ready.filter((p) => !isCircuitOpen(system, p.name));
  const order = healthy.length > 0 ? healthy : ready;

  const attempts: Attempt[] = [];
  for (const p of ready) {
    if (!order.includes(p)) {
      attempts.push({ provider: p.name, ok: false, skipped: true, error: "circuit open (failed recently)" });
      continue;
    }
    if (p.name === down) {
      attempts.push({ provider: p.name, ok: false, simulated: true, error: "simulated outage" });
      continue;
    }
    const t0 = performance.now();
    try {
      const result = await call(p);
      const ms = Math.round(performance.now() - t0);
      markHealthy(system, p.name, ms);
      attempts.push({ provider: p.name, ok: true, latencyMs: ms });
      return { result, provider: p.name, model: p.model, fallback: p !== ready[0], attempts };
    } catch (e) {
      const ms = Math.round(performance.now() - t0);
      const error = e instanceof Error ? (e.name === "TimeoutError" ? "timed out" : e.message) : String(e);
      markFailed(system, p.name, error);
      attempts.push({ provider: p.name, ok: false, latencyMs: ms, error: error.slice(0, 200) });
    }
  }
  throw new AllProvidersFailedError(attempts);
}

/** Snapshot for /api/health: config + circuit state from real traffic (no paid probe calls). */
export function health(system: 1 | 2, providers: Provider[]): ProviderHealth[] {
  return providers.map((p) => {
    const s = circuits.get(key(system, p.name));
    return {
      provider: p.name,
      model: p.configured ? p.model : null,
      configured: p.configured,
      local: !!p.local,
      status: !p.configured ? "not_configured" : isCircuitOpen(system, p.name) ? "down" : "up",
      lastError: s?.lastError ?? null,
      lastLatencyMs: s?.lastLatencyMs ?? null,
    };
  });
}

/** Parse "a,b,c" from env into a de-duplicated list, falling back to a default order. */
export function providerOrder(env: string | undefined, fallback: string): string[] {
  return [...new Set((env?.trim() || fallback).split(",").map((s) => s.trim()).filter(Boolean))];
}
