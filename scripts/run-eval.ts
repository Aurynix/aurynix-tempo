/**
 * Score one provider on data/eval-set.json before switching to it.
 *
 *   npm run eval -- --provider=vercel-gateway --system=1     # Jev
 *   npm run eval -- --provider=vercel-gateway                # System 2 LLM via the gateway
 *   npm run eval -- --provider=gemini --delay=7000           # pace calls for free-tier limits
 *   npm run eval -- --provider=simulator --scenario=support --limit=10
 *   npm run eval -- --provider=vercel-gateway --system=1 --out=data/results/jev.json
 *   npm run eval -- --rescore=data/results/jev.json        # re-score recorded answers after a label change (no calls)
 *
 * Scoring: yes/no and choice must match (or be listed in the item's `alt`: for ambiguous yes/no items
 * the reviewer can accept the other answer too); scores count
 * as correct within ±1 level. Reports accuracy per field, scenario, language and difficulty,
 * plus parse failures, errors, latency and cost. Each item is one real model call.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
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
/** --rescore=<results file>: score the answers already recorded in that file against the current labels. No model calls. */
type Recorded = { provider: string; system: 1 | 2; date: string; results: { id: string; latencyMs?: number; answers?: Record<string, Answer> | null; error?: string }[] };
const recorded = args.rescore ? (JSON.parse(readFileSync(args.rescore, "utf8")) as Recorded) : null;
if (recorded) args.out ??= args.rescore;

const provider = recorded?.provider ?? args.provider;
if (!provider) {
  console.error("Usage: npm run eval -- --provider=<name> [--system=1|2] [--scenario=id] [--limit=n] [--delay=ms] [--out=file]\n       npm run eval -- --rescore=<results file>");
  process.exit(1);
}
const DECISION_ONLY = ["typesafe", "simulator"];
const system = (recorded?.system ?? Number(args.system ?? (DECISION_ONLY.includes(provider) ? 1 : 2))) as 1 | 2;
const delayMs = Number(args.delay ?? 0);

type Expected = Record<string, boolean | string | number>;
type Item = {
  id: string;
  scenario: ScenarioId;
  lang: string;
  difficulty: string;
  message: string;
  expected: Expected;
  alt?: Record<string, (string | boolean)[]>;
};

const file = JSON.parse(readFileSync(join(process.cwd(), "data/eval-set.json"), "utf8")) as { items: Item[] };
let items = file.items;
if (args.scenario) items = items.filter((i) => i.scenario === args.scenario);
if (args.limit) items = items.slice(0, Number(args.limit));

function isCorrect(field: string, a: Answer | undefined, item: Item): boolean {
  const want = item.expected[field];
  if (!a) return false;
  if (a.type === "noul") return a.p >= 0.5 === want || !!item.alt?.[field]?.includes(a.p >= 0.5);
  if (a.type === "choice") return a.choice === want || !!item.alt?.[field]?.includes(a.choice);
  return typeof want === "number" && Math.abs(a.score - want) <= 1;
}

function show(a: Answer | undefined): string {
  if (!a) return "∅";
  if (a.type === "noul") return `${a.p >= 0.5} (p=${a.p.toFixed(2)})`;
  if (a.type === "choice") return `${a.choice} (${a.confidence.toFixed(2)})`;
  return a.score.toFixed(2);
}

/** Tally of correct answers out of answered fields, grouped by a key. */
class Tally {
  private m = new Map<string, { ok: number; n: number }>();
  add(key: string, ok: boolean) {
    const t = this.m.get(key) ?? { ok: 0, n: 0 };
    t.ok += ok ? 1 : 0;
    t.n += 1;
    this.m.set(key, t);
  }
  print(title: string) {
    console.log(`\n${title}`);
    for (const [k, { ok, n }] of [...this.m.entries()].sort()) {
      console.log(`  ${k.padEnd(22)} ${String(ok).padStart(3)}/${String(n).padEnd(3)} ${((100 * ok) / n).toFixed(0).padStart(3)}%`);
    }
  }
}

const byField = new Tally();
const byScenario = new Tally();
const byLang = new Tally();
const byDifficulty = new Tally();
const latencies: number[] = [];
const results: unknown[] = [];
let errors = 0;
let parseFailed = 0;
let parseCleaned = 0;
let cost = 0;
let costKnown = true;

console.log(`System ${system} · provider=${provider} · ${items.length} items${recorded ? ` · re-scoring the run from ${recorded.date}` : ""}\n`);

async function main() {
  for (const [i, item] of items.entries()) {
    if (i > 0 && delayMs && !recorded) await new Promise((r) => setTimeout(r, delayMs));
    const sc = SCENARIOS[item.scenario];
    try {
      let r: { latencyMs: number; answers?: Record<string, Answer> | null };
      if (recorded) {
        const rec = recorded.results.find((x) => x.id === item.id);
        if (!rec || rec.error) throw new Error(rec?.error ?? "not in the recorded run");
        r = { latencyMs: rec.latencyMs ?? 0, answers: rec.answers };
        costKnown = false;
      } else {
        const live =
          system === 2
            ? await system2(item.message, sc.questions, sc.role, { only: provider })
            : await system1(item.message, sc.questions, sc.simHints, { only: provider });
        r = live;
        if (live.costUsd === null) costKnown = false;
        else cost += live.costUsd;
        if (live.system === 2 && live.parse === "failed") parseFailed++;
        if (live.system === 2 && live.parse === "cleaned") parseCleaned++;
      }
      latencies.push(r.latencyMs);

      const misses: string[] = [];
      for (const field of Object.keys(item.expected)) {
        const ok = isCorrect(field, r.answers?.[field], item);
        byField.add(`${item.scenario}.${field}`, ok);
        byScenario.add(item.scenario, ok);
        byLang.add(item.lang, ok);
        byDifficulty.add(item.difficulty, ok);
        if (!ok) misses.push(`${field}: want ${item.expected[field]}, got ${show(r.answers?.[field])}`);
      }
      results.push({ id: item.id, ok: misses.length === 0, latencyMs: r.latencyMs, answers: r.answers, misses });
      console.log(`${item.id.padEnd(9)} ${misses.length ? "✗" : "✓"} ${String(r.latencyMs).padStart(5)}ms ${misses.join("; ")}`);
    } catch (e) {
      errors++;
      results.push({ id: item.id, error: (e as Error).message });
      console.log(`${item.id.padEnd(9)} ERROR ${(e as Error).message.slice(0, 140)}`);
    }
  }

  const n = items.length;
  const sorted = [...latencies].sort((a, b) => a - b);
  const q = (p: number) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] : NaN);

  console.log("\n══ Summary (accuracy over answered fields) ══");
  byScenario.print("By scenario");
  byLang.print("By language");
  byDifficulty.print("By difficulty");
  byField.print("By field");
  console.log("");
  console.log(`errors              ${errors}/${n}`);
  if (system === 2 && !recorded) console.log(`parse failed        ${parseFailed}/${n} (cleaned: ${parseCleaned})`);
  console.log(`latency p50 / p95   ${q(0.5)}ms / ${q(0.95)}ms`);
  console.log(`total cost          ${costKnown ? "$" + cost.toFixed(6) : "n/a (set prices in env)"}`);

  if (args.out) {
    mkdirSync(dirname(args.out), { recursive: true });
    // A re-score keeps the run's date (the answers are from then) and notes when the labels were re-applied.
    const meta = recorded ? { date: recorded.date, rescored: new Date().toISOString() } : { date: new Date().toISOString() };
    writeFileSync(args.out, JSON.stringify({ provider, system, ...meta, results }, null, 1));
    console.log(`results written to  ${args.out}`);
  }
}

main();
