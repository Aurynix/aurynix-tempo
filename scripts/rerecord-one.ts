/**
 * Re-record one System 1 preset entry in data/recorded.json (e.g. one that caught a cold start),
 * leaving every other recording untouched. A throwaway warm-up call goes first.
 *
 *   node --env-file-if-exists=.env.local --conditions=react-server --import tsx scripts/rerecord-one.ts <scenario> "<message>"
 */
import { readFileSync, writeFileSync } from "node:fs";
import { SCENARIOS, type ScenarioId } from "../lib/questions";
import { system1 } from "../lib/system1";

async function main() {
  const [id, msg] = process.argv.slice(2) as [ScenarioId, string];
  const sc = SCENARIOS[id];
  if (!sc || !msg) throw new Error("usage: rerecord-one.ts <scenario> <message>");
  const file = "data/recorded.json";
  const data = JSON.parse(readFileSync(file, "utf8"));
  const key = `1|${id}|${msg.trim()}`;
  if (!data.entries[key]) throw new Error(`no recorded entry for ${key}`);

  const warm = await system1(msg, sc.questions, sc.simHints, { only: "vercel-gateway" });
  const r = await system1(msg, sc.questions, sc.simHints, { only: "vercel-gateway" });
  if (r.simulated) throw new Error("live call failed; recording left unchanged");

  console.log(`old ${data.entries[key].latencyMs}ms · warm-up ${warm.latencyMs}ms · new ${r.latencyMs}ms`);
  data.entries[key] = { ...r, source: "recorded" };
  writeFileSync(file, JSON.stringify(data, null, 1) + "\n");
  console.log(`cost $${((warm.costUsd ?? 0) + (r.costUsd ?? 0)).toFixed(6)} → ${file}`);
}

main();
