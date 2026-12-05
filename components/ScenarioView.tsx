import Link from "next/link";
import { SplitScreen } from "@/components/SplitScreen";
import { SCENARIOS, SCENARIO_IDS, type ScenarioId } from "@/lib/questions";

/** Body of /scenarios and /scenarios/[id]. */
export function ScenarioView({ id }: { id: ScenarioId }) {
  const scenario = SCENARIOS[id];

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-10">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Scenarios</h1>
        <p className="max-w-2xl text-sm text-zinc-400">
          The same race in four real jobs. Each one asks both systems the same typed questions.
        </p>
      </div>

      <nav className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4" aria-label="Scenarios">
        {SCENARIO_IDS.map((sid) => {
          const sc = SCENARIOS[sid];
          const active = sid === id;
          return (
            <Link
              key={sid}
              href={`/scenarios/${sid}`}
              scroll={false}
              aria-current={active ? "page" : undefined}
              className={`rounded-xl border p-3 transition ${
                active
                  ? "border-cyan-500/70 bg-cyan-500/10"
                  : "border-zinc-800 bg-zinc-950/70 hover:border-zinc-600"
              }`}
            >
              <div className="text-sm font-semibold text-zinc-100">
                {sc.emoji} {sc.title}
              </div>
              <p className="mt-1 text-xs text-zinc-400">{sc.description}</p>
            </Link>
          );
        })}
      </nav>

      <div className="flex flex-wrap gap-2 text-xs text-zinc-500">
        <span>Questions:</span>
        {Object.entries(scenario.questions).map(([name, q]) => (
          <span key={name} className="rounded border border-zinc-800 px-1.5 py-0.5 font-mono">
            {q.type} · {name}
          </span>
        ))}
      </div>

      {/* key resets the panels when switching scenario */}
      <SplitScreen key={id} scenarioId={id} />
    </main>
  );
}
