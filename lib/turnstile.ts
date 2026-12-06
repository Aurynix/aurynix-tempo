import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Cloudflare Turnstile, verified once per visitor: /api/verify checks the widget token,
 * then sets a signed cookie for an hour so the two parallel model calls don't each need
 * a fresh token. Off unless TURNSTILE_SECRET_KEY is set.
 */

export const COOKIE = "tempo_human";
const TTL_S = 60 * 60;

export const turnstileEnabled = () => !!process.env.TURNSTILE_SECRET_KEY;

const sign = (exp: string) =>
  createHmac("sha256", process.env.TURNSTILE_SECRET_KEY!).update(`tempo:${exp}`).digest("base64url");

export function makeCookie(): { value: string; maxAge: number } {
  const exp = String(Math.floor(Date.now() / 1000) + TTL_S);
  return { value: `${exp}.${sign(exp)}`, maxAge: TTL_S };
}

export function hasValidCookie(request: Request): boolean {
  const raw = request.headers
    .get("cookie")
    ?.split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);
  if (!raw) return false;
  const [exp, sig] = raw.split(".");
  if (!exp || !sig || Number(exp) < Date.now() / 1000) return false;
  const expected = Buffer.from(sign(exp));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export async function verifyToken(token: string, ip: string): Promise<boolean> {
  const body = new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY!, response: token, remoteip: ip });
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body,
    signal: AbortSignal.timeout(10_000),
  });
  const data = (await res.json().catch(() => ({}))) as { success?: boolean };
  return data.success === true;
}
