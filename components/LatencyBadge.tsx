"use client";

import { useEffect, useState } from "react";
import { useI18n } from "./I18nProvider";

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
  const { dict } = useI18n();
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
  if (ms === null) return <span className="font-mono text-sm text-subtle">—</span>;

  return (
    <span
      className={`font-mono text-sm tabular-nums ${running ? "text-beta" : "text-live-text"}`}
      title={running ? dict.panel.elapsed : dict.panel.measured}
      dir="ltr"
    >
      {ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(2)} s`}
    </span>
  );
}
