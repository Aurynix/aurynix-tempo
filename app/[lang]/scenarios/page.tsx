import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ScenarioView } from "@/components/ScenarioView";
import { getDict, isLocale } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/scenarios">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const { meta } = getDict(lang);
  return { title: meta.scenariosTitle, description: meta.scenariosDescription };
}

export default async function ScenariosPage({ params }: PageProps<"/[lang]/scenarios">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <ScenarioView id="support" lang={lang} />;
}
