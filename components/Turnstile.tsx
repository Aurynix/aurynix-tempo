"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "./I18nProvider";

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

function loadScript(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  return new Promise((resolve, reject) => {
    let s = document.querySelector<HTMLScriptElement>(`script[src="${SRC}"]`);
    if (!s) {
      s = document.createElement("script");
      s.src = SRC;
      s.async = true;
      document.head.appendChild(s);
    }
    s.addEventListener("load", () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("no turnstile"))));
    s.addEventListener("error", () => reject(new Error("turnstile failed to load")));
  });
}

/** Cloudflare's human check. On success, trades the token for a one-hour cookie via /api/verify. */
export function Turnstile({ siteKey, onVerified, onFailed }: { siteKey: string; onVerified: () => void; onFailed?: () => void }) {
  const { lang, dict } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const [error, setErrorText] = useState<string | null>(null);
  const done = useRef(onVerified);
  const failed = useRef(onFailed);
  useEffect(() => {
    done.current = onVerified;
    failed.current = onFailed;
  }, [onVerified, onFailed]);

  useEffect(() => {
    let id: string | null = null;
    let api: TurnstileApi | null = null;
    let cancelled = false;
    const setError = (text: string | null) => {
      setErrorText(text);
      if (text) failed.current?.();
    };
    loadScript()
      .then((t) => {
        if (cancelled || !ref.current) return;
        api = t;
        id = t.render(ref.current, {
          sitekey: siteKey,
          theme: "auto",
          language: lang,
          callback: async (token: string) => {
            const res = await fetch("/api/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ token }),
            });
            if (res.ok) {
              setError(null);
              done.current();
            } else {
              setError(dict.split.verifyFailed);
            }
          },
          "error-callback": () => setError(dict.split.verifyFailed),
        });
      })
      .catch(() => setError(dict.split.verifyFailed));
    return () => {
      cancelled = true;
      if (api && id) api.remove(id);
    };
  }, [siteKey, lang, dict.split.verifyFailed]);

  return (
    <div className="space-y-1">
      <div ref={ref} />
      {error && <p className="text-xs text-danger-text">{error}</p>}
    </div>
  );
}
