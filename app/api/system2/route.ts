import { runHandler } from "@/lib/handler";
import { SCENARIOS } from "@/lib/questions";
import { system2 } from "@/lib/system2";

// Three providers × 15 s timeout, plus headroom.
export const maxDuration = 60;

const BUILDER_ROLE = "You are a careful classification assistant.";

export const POST = runHandler(2, ({ message, scenario, questions, simulateOutage }) => {
  const s = SCENARIOS[scenario];
  return system2(message, questions ?? s.questions, questions ? BUILDER_ROLE : s.role, { simulateOutage });
});
