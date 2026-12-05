import { runHandler } from "@/lib/handler";
import { SCENARIOS } from "@/lib/questions";
import { system2 } from "@/lib/system2";

export const POST = runHandler(({ message, scenario, frontier }) => {
  const s = SCENARIOS[scenario];
  return system2(message, s.questions, s.role, frontier);
});
