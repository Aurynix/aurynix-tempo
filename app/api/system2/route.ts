import { runHandler } from "@/lib/handler";
import { TRIAGE } from "@/lib/questions";
import { system2 } from "@/lib/system2";

export const POST = runHandler(({ message, frontier }) => system2(message, TRIAGE, frontier));
