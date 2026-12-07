import Link from "next/link";
import { SplitScreen } from "@/components/SplitScreen";
import { QuestionType } from "@/components/QuestionType";
import { getDict, localePath, questionLabel, type Locale } from "@/lib/i18n";
import { SCENARIOS, SCENARIO_IDS, type ScenarioId } from "@/lib/questions";

/** Body of /scenarios and /scenarios/[id] (and their /ar versions). */
export function ScenarioView({ id, lang }: { id: ScenarioId; lang: Locale }) {
  const dict = getDict(lang);
  const scenario = SCENARIOS[id];

  return (
    <main className="mx-auto w-full max-w-page flex-1 space-y-6 px-5 py-12">
      <div className="space-y-2">
        <h1 className="text-4xl font-extrabold tracking-display text-ink">{dict.scenariosPage.title}</h1>
        <p className="max-w-2xl text-muted">{dict.scenariosPage.intro}</p>
      </div>

      <nav className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4" aria-label={dict.scenariosPage.nav}>
        {SCENARIO_IDS.map((sid) => {
          const active = sid === id;
          return (
            <Link
              key={sid}
              href={localePath(lang, `/scenarios/${sid}`)}
              scroll={false}
              aria-current={active ? "page" : undefined}
              className={`rounded-tile border p-4 transition ${
                active
                  ? "border-accent bg-accent-soft shadow-glow"
                  : "border-line bg-surface hover:border-line-strong"
              }`}
            >
              <div className="text-sm font-bold text-ink">
                {SCENARIOS[sid].emoji} {dict.scenarios[sid].title}
              </div>
              <p className="mt-1 text-xs text-muted">{dict.scenarios[sid].description}</p>
            </Link>
          );
        })}
      </nav>

      <div className="flex flex-wrap items-center gap-2 text-xs text-subtle">
        <span>{dict.scenariosPage.questions}</span>
        {Object.entries(scenario.questions).map(([name, q]) => (
          <span key={name} className="flex items-center gap-1.5 rounded-md border border-line bg-surface px-2 py-0.5 text-muted">
            <QuestionType type={q.type} />
            {questionLabel(dict, name, q.instructions)}
          </span>
        ))}
      </div>

      {/* key resets the panels when switching scenario */}
      <SplitScreen key={id} scenarioId={id} />
    </main>
  );
}
