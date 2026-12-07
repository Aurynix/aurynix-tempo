"use client";

import { useSyncExternalStore } from "react";

/**
 * Completed lessons, kept in localStorage. Every access is wrapped: private mode, a full disk or
 * a blocked storage API must never break a lesson. The server (and a browser without storage)
 * sees an empty list.
 */
// v2: the course went from 10 lessons to 5, so old progress no longer maps.
const KEY = "tempo:learn:v2";
const listeners = new Set<() => void>();
const EMPTY: number[] = [];
let cache: { raw: string | null; value: number[] } = { raw: null, value: EMPTY };

function read(): number[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return cache.value;
  }
  if (raw === cache.raw) return cache.value;
  let value = EMPTY;
  try {
    const parsed = JSON.parse(raw ?? "[]");
    if (Array.isArray(parsed)) value = parsed.filter((n): n is number => Number.isInteger(n)).sort((a, b) => a - b);
  } catch {
    /* corrupt value: start over */
  }
  cache = { raw, value };
  return value;
}

function write(value: number[]) {
  const raw = JSON.stringify(value);
  try {
    window.localStorage.setItem(KEY, raw);
  } catch {
    /* storage unavailable: keep progress for this page view only */
  }
  cache = { raw, value };
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => e.key === KEY && l();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export function useProgress() {
  const done = useSyncExternalStore(subscribe, read, () => EMPTY);
  return {
    done,
    isDone: (n: number) => done.includes(n),
    complete: (n: number) => {
      if (!read().includes(n)) write([...read(), n].sort((a, b) => a - b));
    },
    reset: () => write([]),
  };
}
