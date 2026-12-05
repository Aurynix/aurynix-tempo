import type { Metadata } from "next";
import { notFound } from "next/navigation";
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

export default async function ScenarioPage({ params }: PageProps<"/[lang]/scenarios/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang) || !isScenario(id)) notFound();
  return <ScenarioView id={id} lang={lang} />;
}
