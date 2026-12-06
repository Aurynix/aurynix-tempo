import { runHandler } from "@/lib/handler";
import { SCENARIOS } from "@/lib/questions";
import { system1 } from "@/lib/system1";

export const POST = runHandler(1, ({ message, scenario, questions, simulateOutage }) => {
  const s = SCENARIOS[scenario];
  // Builder questions have no simulator hints: if Jev is down, the simulator answers ~0.5.
  return system1(message, questions ?? s.questions, questions ? {} : s.simHints, { simulateOutage });
});
