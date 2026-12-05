import { notFound } from "next/navigation";
import { SplitScreen } from "@/components/SplitScreen";
import { getDict, isLocale } from "@/lib/i18n";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const { home } = getDict(lang);

  return (
    <main className="mx-auto w-full max-w-page flex-1 space-y-8 px-5 py-12">
      <div className="space-y-4">
        <p className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent-text">
          <span className="size-1.5 animate-aury-pulse rounded-full bg-accent" aria-hidden="true" />
          {home.badge}
        </p>
        <h1 className="max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-display text-ink sm:text-5xl">
          {home.title} <span className="text-accent-text">{home.titleAccent}</span>
        </h1>
        <p className="max-w-2xl text-muted">{home.intro}</p>
      </div>
      <SplitScreen />
    </main>
  );
}
