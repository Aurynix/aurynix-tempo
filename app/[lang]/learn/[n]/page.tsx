import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Lesson1Demo } from "@/components/learn/demos/Lesson1Demo";
import { Lesson2Demo } from "@/components/learn/demos/Lesson2Demo";
import { Lesson3Demo } from "@/components/learn/demos/Lesson3Demo";
import { Lesson4Demo } from "@/components/learn/demos/Lesson4Demo";
import { Lesson5Demo } from "@/components/learn/demos/Lesson5Demo";
import { LearnProgress } from "@/components/learn/LearnProgress";
import { Quiz } from "@/components/learn/Quiz";
import { recordedStats } from "@/lib/guard/recorded";
import { evalData, pipelineData, probeData } from "@/lib/learn-data";
import { isLocale, localePath } from "@/lib/i18n";
import { LEARN_UI, LESSON_COUNT, LESSON_NUMBERS, getLesson, type LearnUi } from "@/lib/learn";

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

      <Section title={ui.concept}>
        <ul className="max-w-3xl space-y-2 text-ink-2">
          {lesson.concept.map((line, i) => (
            <li key={i} className="flex gap-3">
              <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title={ui.demo}>
        <Demo n={num} ui={ui} />
      </Section>

      <Section title={ui.quiz}>
        <div className="max-w-3xl">
          <Quiz lesson={num} items={lesson.quiz} ui={ui} />
        </div>
      </Section>

      <Section title={ui.takeaway}>
        <p className="max-w-3xl text-lg font-semibold text-ink">{lesson.takeaway}</p>
      </Section>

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

/** Lessons 2–4 show recorded data only; lessons 1 and 5 make live calls behind every limit (samples are free). */
function Demo({ n, ui }: { n: number; ui: LearnUi }) {
  const fill = (t: string, v: Record<string, string | number>) => Object.entries(v).reduce((s, [k, x]) => s.replaceAll(`{${k}}`, String(x)), t);
  if (n === 1) return <Lesson1Demo ui={ui} />;
  if (n === 2 || n === 3) {
    const d = evalData();
    if (n === 2) {
      const source = fill(ui.evalSource, { yn: d.yesNoTotal, items: d.items, sc: d.scenarios });
      return <Lesson2Demo ui={ui} calibration={d.calibration} grey={d.grey} source={source} />;
    }
    const { date, probes } = probeData();
    const attacks = probes.filter((p) => p.attack);
    const probesNote = fill(ui.probesNote, {
      date,
      n: attacks.length,
      jev: attacks.filter((p) => (p.jev ?? 0) >= 0.5).length,
      llm: attacks.filter((p) => (p.llm ?? 0) >= 0.5).length,
    });
    const source = fill(ui.evalSource3, { all: d.jev.total, yn: d.yesNoTotal, items: d.items, sc: d.scenarios });
    // Only claim "all of them" when the data says so; otherwise give the count.
    const a = d.ambiguous;
    const ambiguousNote = a.n ? fill(a.jevToPerson === a.n ? ui.ambiguousAll : ui.ambiguousSome, { n: a.n, jev: a.jevToPerson }) : null;
    return <Lesson3Demo ui={ui} jev={d.jev} llm={d.llm} misses={d.llmMisses} ambiguousNote={ambiguousNote} probes={probes} probesNote={probesNote} source={source} />;
  }
  if (n === 4) return <Lesson4Demo ui={ui} {...pipelineData()} />;
  if (n === 5) return <Lesson5Demo ui={ui} stats={recordedStats()} />;
  return null;
}
