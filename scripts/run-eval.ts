/**
 * Score one provider on data/eval-set.json before switching to it.
 *
 *   npm run eval -- --provider=gemini              # System 2 (LLM)
 *   npm run eval -- --provider=openrouter          # System 2 via OpenRouter
 *   npm run eval -- --provider=simulator --system=1
 *   npm run eval -- --provider=vercel-gateway --system=1
 *   npm run eval -- --provider=gemini --delay=6000   # pace calls for free-tier rate limits
 *
 * Reports accuracy per field, parse failures, errors and latency (p50/p95).
 * Each item is one real model call, so it costs a little on paid providers.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SCENARIOS, type ScenarioId } from "../lib/questions";
import type { Answer } from "../lib/schemas";
import { system1 } from "../lib/system1";
import { system2 } from "../lib/system2";

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v ?? "true"];
  }),
);
const provider = args.provider;
if (!provider) {
  console.error("Usage: npm run eval -- --provider=<name> [--system=1|2]");
  process.exit(1);
}
const DECISION_ONLY = ["vercel-gateway", "typesafe", "simulator"];
const delayMs = Number(args.delay ?? 0);
const system = Number(args.system ?? (DECISION_ONLY.includes(provider) ? 1 : 2)) as 1 | 2;

type Item = { message: string; expected: Record<string, boolean | string> };
const set = JSON.parse(readFileSync(join(process.cwd(), "data/eval-set.json"), "utf8")) as {
  scenario: ScenarioId;
  items: Item[];
};
const scenario = SCENARIOS[set.scenario];

function predicted(a: Answer | undefined): boolean | string | null {
  if (!a) return null;
  if (a.type === "noul") return a.p >= 0.5;
  if (a.type === "choice") return a.choice;
  return null;
}

const fields = Object.keys(set.items[0].expected);
const correct: Record<string, number> = Object.fromEntries(fields.map((f) => [f, 0]));
const latencies: number[] = [];
let errors = 0;
let parseFailed = 0;
let parseCleaned = 0;
let cost = 0;
let costKnown = true;

console.log(`System ${system} · provider=${provider} · ${set.items.length} items · scenario=${set.scenario}\n`);

async function main() {
  for (const [i, item] of set.items.entries()) {
    if (i > 0 && delayMs) await new Promise((r) => setTimeout(r, delayMs));
    try {
      const r =
        system === 2
          ? await system2(item.message, scenario.questions, scenario.role, { only: provider })
          : await system1(item.message, scenario.questions, scenario.simHints, { only: provider });
      latencies.push(r.latencyMs);
      if (r.costUsd === null) costKnown = false;
      else cost += r.costUsd;
      if (r.system === 2 && r.parse === "failed") parseFailed++;
      if (r.system === 2 && r.parse === "cleaned") parseCleaned++;
      const misses: string[] = [];
      for (const f of fields) {
        const got = predicted(r.answers?.[f]);
        if (got === item.expected[f]) correct[f]++;
        else misses.push(`${f}: expected ${item.expected[f]}, got ${got}`);
      }
      console.log(`${String(i + 1).padStart(2)}. ${misses.length ? "✗" : "✓"} ${r.latencyMs}ms ${misses.join("; ")}`);
    } catch (e) {
      errors++;
      console.log(`${String(i + 1).padStart(2)}. ERROR ${(e as Error).message.slice(0, 160)}`);
    }
  }

  const n = set.items.length;
  const pct = (x: number) => `${((100 * x) / n).toFixed(0)}%`;
  const sorted = [...latencies].sort((a, b) => a - b);
  const q = (p: number) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] : NaN);

  console.log("\n── Summary ──");
  const answered = n - errors;
  for (const f of fields) {
    const ofAnswered = answered ? `${((100 * correct[f]) / answered).toFixed(0)}% of answered` : "n/a";
    console.log(`accuracy ${f.padEnd(14)} ${pct(correct[f])} overall · ${ofAnswered}`);
  }
  console.log(`errors              ${errors}/${n}`);
  if (system === 2) console.log(`parse failed        ${parseFailed}/${n} (cleaned: ${parseCleaned})`);
  console.log(`latency p50 / p95   ${q(0.5)}ms / ${q(0.95)}ms`);
  console.log(`total cost          ${costKnown ? "$" + cost.toFixed(6) : "n/a (set prices in env)"}`);
}

main();
