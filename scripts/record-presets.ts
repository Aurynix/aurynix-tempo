/**
 * Record real answers for every preset sample message (both languages, both systems) into
 * data/recorded.json. The site serves these for preset messages and in demo mode, so presets
 * never cost anything live. Rerun after changing a model, a prompt or the samples:
 *
 *   npm run record
 */
import { writeFileSync } from "node:fs";
import { getDict, LOCALES } from "../lib/i18n";
import { SCENARIO_IDS, SCENARIOS } from "../lib/questions";
import { system1 } from "../lib/system1";
import { system2 } from "../lib/system2";

async function main() {
  const entries: Record<string, unknown> = {};
  let cost = 0;
  for (const lang of LOCALES) {
    for (const id of SCENARIO_IDS) {
      const sc = SCENARIOS[id];
      for (const sample of getDict(lang).scenarios[id].samples) {
        const msg = sample.text.trim();
        const [r1, r2] = await Promise.all([
          system1(msg, sc.questions, sc.simHints, { only: "vercel-gateway" }),
          system2(msg, sc.questions, sc.role, { only: "vercel-gateway" }),
        ]);
        entries[`1|${id}|${msg}`] = { ...r1, source: "recorded" };
        entries[`2|${id}|${msg}`] = { ...r2, source: "recorded" };
        cost += (r1.costUsd ?? 0) + (r2.costUsd ?? 0);
        console.log(`${lang} ${id.padEnd(10)} ${r1.latencyMs}ms / ${r2.latencyMs}ms ${r2.parse}  ${msg.slice(0, 50)}`);
      }
    }
  }
  writeFileSync("data/recorded.json", JSON.stringify({ recordedAt: new Date().toISOString(), entries }, null, 1) + "\n");
  console.log(`\n${Object.keys(entries).length} answers recorded, cost $${cost.toFixed(6)} → data/recorded.json`);
}

main();
