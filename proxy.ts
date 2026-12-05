import { NextResponse, type NextRequest } from "next/server";

// English is served at the bare URLs ("/", "/scenarios"), Arabic under "/ar".
// Pages live in app/[lang], so bare URLs are rewritten to /en internally.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Arabic: served as is.
  if (pathname === "/ar" || pathname.startsWith("/ar/")) return;

  // Someone typed /en/...: send them to the canonical bare URL.
  if (pathname === "/en" || pathname.startsWith("/en/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(3) || "/";
    return NextResponse.redirect(url, 308);
  }

  const url = request.nextUrl.clone();
  url.pathname = `/en${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // Skip API routes, Next internals, metadata images and any file with an extension.
  matcher: ["/((?!api|_next|opengraph-image|.*\\..*).*)"],
};
