"use client";

import { createContext, useContext } from "react";
import type { Dict, Locale } from "@/lib/i18n";

const I18nContext = createContext<{ lang: Locale; dict: Dict } | null>(null);

/** Gives client components the current language and its dictionary (set by the [lang] layout). */
export function I18nProvider({ lang, dict, children }: { lang: Locale; dict: Dict; children: React.ReactNode }) {
  return <I18nContext.Provider value={{ lang, dict }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const v = useContext(I18nContext);
  if (!v) throw new Error("useI18n must be used inside <I18nProvider>");
  return v;
}
