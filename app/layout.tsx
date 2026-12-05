import type { Metadata, Viewport } from "next";
import { Cairo, Inter } from "next/font/google";
import Link from "next/link";
import { brand, product, themeColor, themeScript } from "@/brand";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import "./globals.css";

// Variable names are the ones the brand font stack reads.
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
// Inter has no Arabic glyphs; the browser falls back to Cairo (needed for the Learn page).
const cairo = Cairo({ variable: "--font-arabic", subsets: ["arabic"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(product.url),
  title: { default: `${product.name}: fast vs slow thinking`, template: `%s · ${product.name}` },
  description:
    "A System 1 decision model and a System 2 LLM answer the same input side by side. Compare speed, cost, output type and reliability.",
  applicationName: product.name,
  openGraph: { siteName: product.name, type: "website", url: product.url },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor };

const NAV = [
  { href: "/", label: "Split screen" },
  { href: "/scenarios", label: "Scenarios" },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-theme is set by themeScript before paint, so React must not complain about it.
    <html lang="en" className={`${inter.variable} ${cairo.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <header className="sticky top-0 z-20 border-b border-line bg-header backdrop-blur">
          <div className="mx-auto flex max-w-page items-center justify-between gap-4 px-5 py-3">
            <Link href="/" aria-label={`${product.name} home`} className="rounded-btn">
              <Logo size={30} />
            </Link>
            <nav className="flex items-center gap-1 text-sm font-medium sm:gap-2" aria-label="Main">
              {NAV.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  className="rounded-btn px-3 py-2 text-muted transition hover:bg-surface-2 hover:text-ink"
                >
                  {n.label}
                </Link>
              ))}
              <ThemeToggle />
            </nav>
          </div>
        </header>

        {children}

        <footer className="mt-10 border-t border-line">
          <div className="mx-auto grid max-w-page gap-6 px-5 py-8 text-sm sm:grid-cols-[1fr_auto]">
            <div className="space-y-2">
              <Logo size={24} />
              <p className="max-w-md text-subtle">
                Inputs are sent to third-party models. Don&apos;t paste personal data. Jev is a product of TypeSafe AI;
                this project is independent and not affiliated with TypeSafe.
              </p>
              <p className="text-subtle">
                Confidence ≠ Proof · Probability ≠ Explanation
              </p>
            </div>
            <div className="space-y-2">
              <p className="font-semibold text-ink">More from {brand.name}</p>
              <ul className="space-y-1">
                {brand.products.map((p) => (
                  <li key={p.slug}>
                    <a href={p.url} className="text-muted transition hover:text-accent-text">
                      {p.shortName} <span className="text-subtle">· {p.tagline}</span>
                    </a>
                  </li>
                ))}
                <li className="flex gap-3 pt-1">
                  <a href={brand.url} className="text-muted hover:text-accent-text">
                    aurynix.dev
                  </a>
                  <a href={product.repo} className="text-muted hover:text-accent-text">
                    GitHub
                  </a>
                  <a href={`mailto:${brand.email}`} className="text-muted hover:text-accent-text">
                    {brand.email}
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
