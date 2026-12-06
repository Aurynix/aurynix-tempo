import { connection } from "next/server";
import { decisionHealth } from "@/lib/decision/router";
import { llmHealth } from "@/lib/llm/router";
import type { HealthReport } from "@/lib/schemas";

// Reports which providers are configured and whether each is up, based on real traffic
// (circuit breaker state). It makes no model calls, so it is free and safe to poll.
export async function GET() {
  await connection(); // always at request time, never prerendered
  const report: HealthReport = { system1: decisionHealth(), system2: llmHealth() };
  return Response.json(report, { headers: { "Cache-Control": "no-store" } });
}
