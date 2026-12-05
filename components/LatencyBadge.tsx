"use client";

import { useEffect, useState } from "react";

/** Live-ticking timer while running, then the measured server latency. */
export function LatencyBadge({
  running,
  startedAt,
  latencyMs,
}: {
  running: boolean;
  startedAt: number | null;
  latencyMs: number | null;
}) {
  const [now, setNow] = useState(() => performance.now());

  useEffect(() => {
    if (!running) return;
    let id = 0;
    const tick = () => {
      setNow(performance.now());
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [running]);

  const ms = running && startedAt !== null ? now - startedAt : latencyMs;
  if (ms === null) return <span className="font-mono text-sm text-zinc-500">—</span>;

  return (
    <span
      className={`font-mono text-sm tabular-nums ${running ? "text-amber-300" : "text-emerald-300"}`}
      title={running ? "Elapsed in your browser" : "Measured on the server"}
    >
      {ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(2)} s`}
    </span>
  );
}
