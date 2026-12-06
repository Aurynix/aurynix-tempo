import { runHandler } from "@/lib/handler";
import { SCENARIOS } from "@/lib/questions";
import { system1 } from "@/lib/system1";

export const POST = runHandler("s1", ({ message, scenario, simulateOutage }) => {
  const s = SCENARIOS[scenario];
  return system1(message, s.questions, s.simHints, { simulateOutage });
});
