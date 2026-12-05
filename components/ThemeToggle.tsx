"use client";

import { useI18n } from "./I18nProvider";

// Same storage key and attribute as aurynix.dev (`localStorage.theme`, <html data-theme>).
// Icons switch with CSS, so the server and client render identical markup.
export function ThemeToggle() {
  const { dict } = useI18n();
  function toggle() {
    const d = document.documentElement;
    const next = d.dataset.theme === "dark" ? "light" : "dark";
    d.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {
      /* private mode: still switches for this visit */
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dict.nav.theme}
      title={dict.nav.theme}
      className="grid size-9 place-items-center rounded-btn border border-line text-muted transition hover:border-line-strong hover:text-ink"
    >
      {/* moon in light mode */}
      <svg viewBox="0 0 24 24" className="size-4 dark:hidden" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" strokeLinejoin="round" />
      </svg>
      {/* sun in dark mode */}
      <svg viewBox="0 0 24 24" className="hidden size-4 dark:block" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" strokeLinecap="round" />
      </svg>
    </button>
  );
}
