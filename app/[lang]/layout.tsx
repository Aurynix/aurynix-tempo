import type { Metadata, Viewport } from "next";
import { Cairo, Inter } from "next/font/google";
import Link from "next/link";
import { notFound } from "next/navigation";
import { brand, product, themeColor, themeScript } from "@/brand";
import { I18nProvider } from "@/components/I18nProvider";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { ThemeSync } from "@/components/ThemeSync";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { isolateLatin } from "@/lib/bidi";
import { LOCALES, dirOf, getDict, isLocale, localePath } from "@/lib/i18n";
import { LEARN_UI } from "@/lib/learn";
import "../globals.css";

// Variable names are the ones the brand font stack reads.
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
// Inter has no Arabic glyphs; the browser falls back to Cairo for them.
const cairo = Cairo({ variable: "--font-arabic", subsets: ["arabic"], display: "swap" });

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const dict = getDict(lang);
  return {
    metadataBase: new URL(product.url),
    title: { default: dict.meta.title, template: `%s · ${lang === "ar" ? isolateLatin(product.name) : product.name}` },
    description: dict.meta.description,
    applicationName: product.name,
    alternates: { languages: { en: "/", ar: "/ar" } },
    openGraph: { siteName: product.name, type: "website", locale: lang === "ar" ? "ar" : "en" },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = { themeColor };

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDict(lang);
  const nav = [
    { href: localePath(lang, "/"), label: dict.nav.split },
    { href: localePath(lang, "/scenarios"), label: dict.nav.scenarios },
    { href: localePath(lang, "/learn"), label: LEARN_UI[lang].nav },
  ];

  return (
    // data-theme is set by themeScript before paint, so React must not complain about it.
    <html
      lang={lang}
      dir={dirOf(lang)}
      className={`${inter.variable} ${cairo.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <ThemeSync lang={lang} />
        <I18nProvider lang={lang} dict={dict}>
          <header className="sticky top-0 z-20 border-b border-line bg-header backdrop-blur">
            <div className="mx-auto flex max-w-page items-center justify-between gap-4 px-5 py-3">
              {/* The logo is a Latin-script brand name: keep it LTR in Arabic too */}
              <Link href={localePath(lang, "/")} aria-label={product.name} className="rounded-btn" dir="ltr">
                <Logo size={30} />
              </Link>
              <nav className="flex items-center gap-1 text-sm font-medium sm:gap-2" aria-label={dict.nav.main}>
                {nav.map((n) => (
                  <Link
                    key={n.href}
                    href={n.href}
                    className="hidden rounded-btn px-3 py-2 text-muted transition hover:bg-surface-2 hover:text-ink sm:inline-block"
                  >
                    {n.label}
                  </Link>
                ))}
                <LanguageSwitch />
                <ThemeToggle />
              </nav>
            </div>
            {/* Small screens: page links on their own row */}
            <nav className="mx-auto flex max-w-page gap-1 px-5 pb-2 text-sm font-medium sm:hidden" aria-label={dict.nav.main}>
              {nav.map((n) => (
                <Link key={n.href} href={n.href} className="rounded-btn px-3 py-1.5 text-muted hover:bg-surface-2 hover:text-ink">
                  {n.label}
                </Link>
              ))}
            </nav>
          </header>

          {children}

          <footer className="mt-10 border-t border-line">
            <div className="mx-auto flex max-w-page flex-col gap-4 px-5 py-8 text-sm sm:flex-row sm:items-center sm:justify-between">
              <span dir="ltr" className="inline-block">
                <Logo size={24} />
              </span>
              <div className="flex flex-wrap gap-x-4 gap-y-1" dir="ltr">
                <a href={brand.url} className="font-semibold text-muted hover:text-accent-text">
                  aurynix.dev
                </a>
                <a href={product.repo} className="text-muted hover:text-accent-text">
                  GitHub
                </a>
                <a href={`mailto:${brand.email}`} className="text-muted hover:text-accent-text">
                  {brand.email}
                </a>
              </div>
            </div>
          </footer>
        </I18nProvider>
      </body>
    </html>
  );
}
