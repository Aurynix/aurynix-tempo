"use client";

import { useLayoutEffect } from "react";

/**
 * Keeps the saved theme when switching language. <html> lives in the [lang] layout, so a client
 * navigation between /… and /ar/… re-renders it without its data-theme attribute, and the inline
 * themeScript (which only runs on a full page load) doesn't run again. This reapplies the same
 * choice before paint. Same logic and storage key as brand/index.ts → themeScript.
 */
export function ThemeSync({ lang }: { lang: string }) {
  useLayoutEffect(() => {
    const d = document.documentElement;
    try {
      const m = localStorage.getItem("theme");
      d.dataset.theme = m === "dark" || (m !== "light" && matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light";
    } catch {
      d.dataset.theme ||= "light";
    }
  }, [lang]);
  return null;
}
