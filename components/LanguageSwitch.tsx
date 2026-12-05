"use client";

import { useRouter } from "next/navigation";
import { localePath } from "@/lib/i18n";
import { useI18n } from "./I18nProvider";

// Reads the URL only when clicked (not while rendering): with the Proxy rewrite,
// reading it during render could differ between server and browser.
export function LanguageSwitch() {
  const { lang, dict } = useI18n();
  const router = useRouter();
  const target = lang === "ar" ? "en" : "ar";

  function go(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    const path = window.location.pathname.replace(/^\/ar(?=\/|$)/, "") || "/";
    router.push(localePath(target, path) + window.location.search);
  }

  return (
    <a
      href={localePath(target, "/")}
      onClick={go}
      hrefLang={target}
      lang={target}
      aria-label={dict.nav.switchToAria}
      className="inline-flex h-9 items-center gap-1.5 rounded-btn border border-line px-3 text-sm font-semibold text-muted transition hover:border-line-strong hover:text-ink"
    >
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3Z" />
      </svg>
      {dict.nav.switchTo}
    </a>
  );
}
