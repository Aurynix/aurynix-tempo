import { SplitScreen } from "@/components/SplitScreen";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-page flex-1 space-y-8 px-5 py-12">
      <div className="space-y-4">
        <p className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent-text">
          <span className="size-1.5 animate-aury-pulse rounded-full bg-accent" aria-hidden="true" />
          System 1 vs System 2 · live
        </p>
        <h1 className="max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-display text-ink sm:text-5xl">
          Fast thinking vs slow thinking. <span className="text-accent-text">Side by side.</span>
        </h1>
        <p className="max-w-2xl text-muted">
          One message, two systems. A System 1 decision model returns typed answers with probabilities. A System 2 LLM
          returns free text. Compare speed, cost, output type and reliability.
        </p>
      </div>
      <SplitScreen />
    </main>
  );
}
