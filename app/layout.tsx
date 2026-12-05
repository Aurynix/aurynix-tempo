import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Aurynix Tempo · Fast vs slow thinking",
  description: "A System 1 decision model and a System 2 LLM answer the same input, side by side.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <header className="border-b border-zinc-900">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <Link href="/" className="font-semibold">
              ⚡🧠 Aurynix Tempo
            </Link>
            <nav className="flex items-center gap-4 text-sm text-zinc-400">
              <Link href="/" className="hover:text-zinc-100">
                Split screen
              </Link>
              <Link href="/scenarios" className="hover:text-zinc-100">
                Scenarios
              </Link>
              <span className="hidden text-xs text-zinc-500 sm:inline">Confidence ≠ Proof</span>
            </nav>
          </div>
        </header>
        {children}
        <footer className="border-t border-zinc-900 px-4 py-4 text-center text-xs text-zinc-500">
          Inputs are sent to third-party models. Don&apos;t paste personal data. · Jev is a product of TypeSafe AI; this
          project is independent.
        </footer>
      </body>
    </html>
  );
}
