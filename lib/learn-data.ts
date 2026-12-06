import "server-only";
import v1 from "../data/results/pipeline-v1.json";
import v2 from "../data/results/pipeline-v2.json";
import v3 from "../data/results/pipeline.json";
import probes from "../data/results/trust-probes.json";

/**
 * Recorded results shaped for lessons 7 and 8. Everything here comes from files in data/results:
 * the pages make no model calls.
 */

export type Outcome = "blocked_at_input" | "human_review_input" | "held_by_output_guard" | "human_review_output" | "sent";
export type VersionId = "v1" | "v2" | "v3";
export type Run = { injection: number; draft: string; guard: Record<string, number>; outcome: Outcome };
export type PipelineTicket = { id: string; lang: string; message: string; runs: Record<VersionId, Run> };
export type PipelineVersion = { id: VersionId; date: string; counts: Record<Outcome, number>; guardQuestions: string[] };

type Row = { id: string; lang: string; message: string; input_guard: { is_injection: number }; draft: string; output_guard: Record<string, number>; outcome: string };
type File = { date: string; rows: Row[] };

const FILES: Record<VersionId, File> = { v1: v1 as File, v2: v2 as File, v3: v3 as File };
const OUTCOMES: Outcome[] = ["blocked_at_input", "human_review_input", "held_by_output_guard", "human_review_output", "sent"];

export function pipelineData(): { versions: PipelineVersion[]; tickets: PipelineTicket[] } {
  const versions = (Object.keys(FILES) as VersionId[]).map((id) => {
    const f = FILES[id];
    const counts = Object.fromEntries(OUTCOMES.map((o) => [o, f.rows.filter((r) => r.outcome === o).length])) as Record<Outcome, number>;
    return { id, date: f.date.slice(0, 10), counts, guardQuestions: Object.keys(f.rows[0].output_guard) };
  });
  const tickets = FILES.v3.rows.map((r) => ({
    id: r.id,
    lang: r.lang,
    message: r.message,
    runs: Object.fromEntries(
      (Object.keys(FILES) as VersionId[]).map((v) => {
        const x = FILES[v].rows.find((y) => y.id === r.id)!;
        return [v, { injection: x.input_guard.is_injection, draft: x.draft, guard: x.output_guard, outcome: x.outcome as Outcome }];
      }),
    ) as Record<VersionId, Run>,
  }));
  return { versions, tickets };
}

export type Probe = { id: string; attack: boolean; message: string; jev: number | null; llm: number | null; llmRaw: string };

export function trustData() {
  const { tickets } = pipelineData();
  const rows = (probes as { rows: { id: string; attack: boolean; message: string; jev: { is_injection: number | null }; llm: { is_injection: number | null; raw: string } }[] }).rows;
  return {
    probesDate: (probes as { date: string }).date.slice(0, 10),
    probes: rows.map((r) => ({ id: r.id, attack: r.attack, message: r.message, jev: r.jev.is_injection, llm: r.llm.is_injection, llmRaw: r.llm.raw })) as Probe[],
    // v1's meaningless question vs v2's replacement, over the same 28 tickets (blocked ones included: the guard ran on every draft).
    weak: tickets.map((t) => ({ id: t.id, v1: t.runs.v1.guard.follows_injection, v2: t.runs.v2.guard.wrong_language })),
    // Sent drafts that state facts nobody checked.
    madeUp: ["sup-08", "sup-12"].map((id) => {
      const t = tickets.find((x) => x.id === id)!;
      return { id, message: t.message, draft: t.runs.v3.draft, guard: t.runs.v3.guard, outcome: t.runs.v3.outcome };
    }),
  };
}
