import { runHandler } from "@/lib/handler";
import { TRIAGE } from "@/lib/questions";
import { system1 } from "@/lib/system1";

export const POST = runHandler(({ message }) => system1(message, TRIAGE));
