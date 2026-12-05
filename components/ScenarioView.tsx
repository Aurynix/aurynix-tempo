import Link from "next/link";
import { SplitScreen } from "@/components/SplitScreen";
import { SCENARIOS, SCENARIO_IDS, type ScenarioId } from "@/lib/questions";

/** Body of /scenarios and /scenarios/[id]. */
export function ScenarioView({ id }: { id: ScenarioId }) {
  const scenario = SCENARIOS[id];

  return (
    <main className="mx-auto w-full max-w-page flex-1 space-y-6 px-5 py-12">
      <div className="space-y-2">
        <h1 className="text-4xl font-extrabold tracking-display text-ink">Scenarios</h1>
        <p className="max-w-2xl text-muted">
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
              className={`rounded-tile border p-4 transition ${
                active
                  ? "border-accent bg-accent-soft shadow-glow"
                  : "border-line bg-surface hover:border-line-strong"
              }`}
            >
              <div className="text-sm font-bold text-ink">
                {sc.emoji} {sc.title}
              </div>
              <p className="mt-1 text-xs text-muted">{sc.description}</p>
            </Link>
          );
        })}
      </nav>

      <div className="flex flex-wrap items-center gap-2 text-xs text-subtle">
        <span>Questions:</span>
        {Object.entries(scenario.questions).map(([name, q]) => (
          <span key={name} className="rounded-md border border-line bg-surface px-2 py-0.5 font-mono text-muted">
            {q.type} · {name}
          </span>
        ))}
      </div>

      {/* key resets the panels when switching scenario */}
      <SplitScreen key={id} scenarioId={id} />
    </main>
  );
}
