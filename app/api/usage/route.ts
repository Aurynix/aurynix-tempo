import { connection } from "next/server";
import { usage } from "@/lib/guard/budget";
import { PER_DAY, PER_HOUR } from "@/lib/ratelimit";

// Today's live runs and spend against the caps, and whether the site is in demo mode.
// Counters only: no keys, no IPs, no messages. Two Redis reads, no model calls.
export async function GET() {
  await connection();
  return Response.json(await usage({ hour: PER_HOUR, day: PER_DAY }), { headers: { "Cache-Control": "no-store" } });
}
