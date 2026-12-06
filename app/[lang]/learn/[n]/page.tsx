import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Lesson1Demo } from "@/components/learn/demos/Lesson1Demo";
import { Lesson2Demo } from "@/components/learn/demos/Lesson2Demo";
import { Lesson3Demo } from "@/components/learn/demos/Lesson3Demo";
import { Lesson7Demo } from "@/components/learn/demos/Lesson7Demo";
import { Lesson8Demo } from "@/components/learn/demos/Lesson8Demo";
import { Lesson9Demo } from "@/components/learn/demos/Lesson9Demo";
import { Lesson10Demo } from "@/components/learn/demos/Lesson10Demo";
import { LearnProgress } from "@/components/learn/LearnProgress";
import { Quiz } from "@/components/learn/Quiz";
import { recordedExact, recordedStats } from "@/lib/guard/recorded";
import { pipelineData, trustData } from "@/lib/learn-data";
import { getDict, isLocale, localePath, type Locale } from "@/lib/i18n";
import { LEARN_UI, LESSON_COUNT, LESSON_NUMBERS, getLesson, type LearnUi } from "@/lib/learn";
import { SCENARIOS } from "@/lib/questions";
import type { System1Result } from "@/lib/schemas";

// Combined with the [lang] layout's params: every language × lesson is prerendered.
export function generateStaticParams() {
  return LESSON_NUMBERS.map((n) => ({ n: String(n) }));
}

const parse = (n: string) => (/^\d+$/.test(n) && Number(n) >= 1 && Number(n) <= LESSON_COUNT ? Number(n) : null);

export async function generateMetadata({ params }: PageProps<"/[lang]/learn/[n]">): Promise<Metadata> {
  const { lang, n } = await params;
  const num = parse(n);
  if (!isLocale(lang) || !num) return {};
  const lesson = getLesson(lang, num)!;
  return { title: `${LEARN_UI[lang].lesson.replace("{n}", String(num))}: ${lesson.title}`, description: lesson.summary };
}

// URL data is read inside Suspense so every lesson link shares one prefetched shell (instant navigation).
export default function LessonPage({ params }: PageProps<"/[lang]/learn/[n]">) {
  return (
    <Suspense fallback={<LessonSkeleton />}>
      <LessonBody params={params} />
    </Suspense>
  );
}

function LessonSkeleton() {
  return (
    <main className="mx-auto w-full max-w-page flex-1 space-y-6 px-5 py-10" aria-busy>
      <div className="h-2 rounded-full bg-line" />
      <div className="h-10 w-2/3 animate-pulse rounded-btn bg-surface-2" />
      <div className="h-40 animate-pulse rounded-tile bg-surface-2" />
    </main>
  );
}

async function LessonBody({ params }: { params: PageProps<"/[lang]/learn/[n]">["params"] }) {
  const { lang, n } = await params;
  const num = parse(n);
  if (!isLocale(lang) || !num) notFound();
  const ui = LEARN_UI[lang];
  const lesson = getLesson(lang, num)!;

  return (
    <main className="mx-auto w-full max-w-page flex-1 space-y-8 px-5 py-10">
      <LearnProgress lang={lang} ui={ui} current={num} />
      <header className="space-y-2">
        <p className="text-sm font-semibold text-accent-text">{ui.lesson.replace("{n}", String(num))}</p>
        <h1 className="text-4xl font-extrabold tracking-display text-ink">{lesson.title}</h1>
        <p className="max-w-2xl text-muted">{lesson.summary}</p>
      </header>

      {!lesson.ready ? (
        <p className="rounded-tile border border-dashed border-line bg-surface p-6 text-muted">{ui.comingSoonBody}</p>
      ) : (
        <>
          <Section title={ui.concept}>
            <ul className="max-w-3xl space-y-2 text-ink-2">
              {lesson.concept!.map((line, i) => (
                <li key={i} className="flex gap-3">
                  <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </Section>

          <Section title={ui.demo}>
            <Demo n={num} lang={lang} ui={ui} />
          </Section>

          <Section title={ui.tryIt}>
            <p className="max-w-3xl rounded-tile border border-accent bg-accent-soft p-4 text-ink-2">{lesson.tryIt}</p>
          </Section>

          <Section title={ui.quiz}>
            <div className="max-w-3xl">
              <Quiz lesson={num} items={lesson.quiz!} ui={ui} />
            </div>
          </Section>

          <Section title={ui.takeaway}>
            <p className="max-w-3xl text-lg font-semibold text-ink">{lesson.takeaway}</p>
          </Section>
        </>
      )}

      <nav className="flex items-center justify-between gap-4 border-t border-line pt-6 text-sm font-semibold" aria-label={ui.overview}>
        {num > 1 ? (
          <Link href={localePath(lang, `/learn/${num - 1}`)} className="rounded-btn px-3 py-2 text-muted hover:bg-surface-2 hover:text-ink">
            <span className="inline-block rtl:rotate-180" aria-hidden>←</span> {ui.prev}
          </Link>
        ) : (
          <span />
        )}
        {num < LESSON_COUNT ? (
          <Link
            href={localePath(lang, `/learn/${num + 1}`)}
            className="rounded-btn bg-accent px-4 py-2 text-accent-ink shadow-glow hover:bg-accent-hover"
          >
            {ui.next} <span className="inline-block rtl:rotate-180" aria-hidden>→</span>
          </Link>
        ) : (
          <Link href={localePath(lang, "/learn")} className="rounded-btn px-3 py-2 text-muted hover:bg-surface-2 hover:text-ink">
            {ui.overview}
          </Link>
        )}
      </nav>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xs font-bold uppercase tracking-brand text-subtle">{title}</h2>
      {children}
    </section>
  );
}

function Demo({ n, lang, ui }: { n: number; lang: Locale; ui: LearnUi }) {
  if (n === 1) return <Lesson1Demo ui={ui} />;
  if (n === 2) {
    // A recorded run of the real model on the first support sample: no live call.
    const message = getDict(lang).scenarios.support.samples[0].text;
    const recorded = recordedExact(1, "support", message) as System1Result | null;
    if (!recorded) return null;
    return <Lesson2Demo ui={ui} message={message} questions={SCENARIOS.support.questions} recorded={recorded} />;
  }
  if (n === 3) return <Lesson3Demo ui={ui} />;
  // Lessons 7 and 8: recorded pipeline runs and probes, no live call.
  if (n === 7) return <Lesson7Demo ui={ui} {...pipelineData()} />;
  if (n === 8) return <Lesson8Demo ui={ui} data={trustData()} />;
  // Costs and latencies from the recorded runs: no live call.
  if (n === 9) return <Lesson9Demo ui={ui} stats={recordedStats()} />;
  if (n === 10) return <Lesson10Demo ui={ui} />;
  return null;
}
