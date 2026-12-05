import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ScenarioView } from "@/components/ScenarioView";
import { SCENARIOS, SCENARIO_IDS, type ScenarioId } from "@/lib/questions";

const isScenario = (v: string): v is ScenarioId => (SCENARIO_IDS as readonly string[]).includes(v);

export function generateStaticParams() {
  return SCENARIO_IDS.map((id) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<"/scenarios/[id]">): Promise<Metadata> {
  const { id } = await params;
  if (!isScenario(id)) return {};
  return { title: `${SCENARIOS[id].title} · Scenarios · Aurynix Tempo`, description: SCENARIOS[id].description };
}

export default async function ScenarioPage({ params }: PageProps<"/scenarios/[id]">) {
  const { id } = await params;
  if (!isScenario(id)) notFound();
  return <ScenarioView id={id} />;
}
