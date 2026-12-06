import "server-only";
import data from "../../data/recorded.json";
import type { ScenarioId } from "../questions";
import type { System1Result, System2Result } from "../schemas";

/**
 * Real answers recorded once for every preset sample (scripts/record-presets.ts).
 * Served at $0 for preset messages, and as the stand-in answer in demo mode or when a visitor
 * hits their limit. A stand-in for another message says which message it was recorded for.
 */
type Result = System1Result | System2Result;
const entries = (data as unknown as { entries: Record<string, Result> }).entries;
const isArabic = (s: string) => /[؀-ۿ]/.test(s);

/** Exact recording for this preset message, or null. */
export function recordedExact(system: 1 | 2, scenario: ScenarioId, message: string): Result | null {
  return entries[`${system}|${scenario}|${message.trim()}`] ?? null;
}

/** Exact recording if there is one, otherwise the first recorded sample of the scenario in the visitor's language. */
export function recordedExample(system: 1 | 2, scenario: ScenarioId, message: string): Result | null {
  const exact = recordedExact(system, scenario, message);
  if (exact) return exact;
  const prefix = `${system}|${scenario}|`;
  const keys = Object.keys(entries).filter((k) => k.startsWith(prefix));
  const key = keys.find((k) => isArabic(k) === isArabic(message)) ?? keys[0];
  return key ? { ...entries[key], recordedFor: key.slice(prefix.length) } : null;
}
