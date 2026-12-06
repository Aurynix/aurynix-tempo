import { runHandler } from "@/lib/handler";
import { SCENARIOS } from "@/lib/questions";
import { system2 } from "@/lib/system2";

// Room for a slow primary that times out plus a fallback answer.
export const maxDuration = 120;

export const POST = runHandler(({ message, scenario, simulateOutage }) => {
  const s = SCENARIOS[scenario];
  return system2(message, s.questions, s.role, { simulateOutage });
});
