import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LearnProgress } from "@/components/learn/LearnProgress";
import { LessonList } from "@/components/learn/LessonList";
import { isLocale } from "@/lib/i18n";
import { LEARN_UI, getLessons } from "@/lib/learn";

export async function generateMetadata({ params }: PageProps<"/[lang]/learn">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return { title: LEARN_UI[lang].nav, description: LEARN_UI[lang].intro };
}

export default function LearnPage({ params }: PageProps<"/[lang]/learn">) {
  return (
    <Suspense fallback={<main className="mx-auto w-full max-w-page flex-1 px-5 py-12" aria-busy />}>
      <LearnBody params={params} />
    </Suspense>
  );
}

async function LearnBody({ params }: { params: PageProps<"/[lang]/learn">["params"] }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const ui = LEARN_UI[lang];
  return (
    <main className="mx-auto w-full max-w-page flex-1 space-y-8 px-5 py-12">
      <div className="space-y-3">
        <h1 className="text-4xl font-extrabold tracking-display text-ink">{ui.title}</h1>
        <p className="max-w-2xl text-muted">{ui.intro}</p>
      </div>
      <LearnProgress lang={lang} ui={ui} />
      <LessonList lang={lang} ui={ui} lessons={getLessons(lang)} />
    </main>
  );
}
