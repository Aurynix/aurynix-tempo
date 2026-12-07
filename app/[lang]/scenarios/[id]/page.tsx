import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ScenarioView } from "@/components/ScenarioView";
import { getDict, isLocale } from "@/lib/i18n";
import { SCENARIO_IDS, type ScenarioId } from "@/lib/questions";

const isScenario = (v: string): v is ScenarioId => (SCENARIO_IDS as readonly string[]).includes(v);

// Combined with the [lang] layout's params: every language × scenario is prerendered.
export function generateStaticParams() {
  return SCENARIO_IDS.map((id) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/scenarios/[id]">): Promise<Metadata> {
  const { lang, id } = await params;
  if (!isLocale(lang) || !isScenario(id)) return {};
  const dict = getDict(lang);
  return {
    title: `${dict.scenarios[id].title} · ${dict.meta.scenariosTitle}`,
    description: dict.scenarios[id].description,
  };
}

// URL data is read inside Suspense so switching scenarios shares one prefetched shell (instant navigation).
export default function ScenarioPage({ params }: PageProps<"/[lang]/scenarios/[id]">) {
  return (
    <Suspense fallback={<ScenarioSkeleton />}>
      <ScenarioBody params={params} />
    </Suspense>
  );
}

function ScenarioSkeleton() {
  return (
    <main className="mx-auto w-full max-w-page flex-1 space-y-6 px-5 py-10" aria-busy>
      <div className="h-10 w-1/2 animate-pulse rounded-btn bg-surface-2" />
      <div className="grid gap-3 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-tile bg-surface-2" />
        ))}
      </div>
      <div className="h-64 animate-pulse rounded-tile bg-surface-2" />
    </main>
  );
}

async function ScenarioBody({ params }: { params: PageProps<"/[lang]/scenarios/[id]">["params"] }) {
  const { lang, id } = await params;
  if (!isLocale(lang) || !isScenario(id)) notFound();
  return <ScenarioView id={id} lang={lang} />;
}
