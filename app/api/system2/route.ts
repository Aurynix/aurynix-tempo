import { runHandler } from "@/lib/handler";
import { SCENARIOS } from "@/lib/questions";
import { system2 } from "@/lib/system2";

// Three providers × 15 s timeout, plus headroom.
export const maxDuration = 60;

export const POST = runHandler("s2", ({ message, scenario, simulateOutage }) => {
  const s = SCENARIOS[scenario];
  return system2(message, s.questions, s.role, { simulateOutage });
});
