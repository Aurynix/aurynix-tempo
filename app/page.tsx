import { SplitScreen } from "@/components/SplitScreen";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-10">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">
          <span className="text-cyan-300">Fast</span> thinking vs <span className="text-violet-300">slow</span> thinking,
          live.
        </h1>
        <p className="max-w-2xl text-sm text-zinc-400">
          One message, two systems. A System 1 decision model returns typed answers with probabilities. A System 2 LLM
          returns free text. Compare speed, cost, output type and reliability.
        </p>
      </div>
      <SplitScreen />
    </main>
  );
}
