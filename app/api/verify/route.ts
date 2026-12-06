import { z } from "zod";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { COOKIE, makeCookie, turnstileEnabled, verifyToken } from "@/lib/turnstile";

const Body = z.object({ token: z.string().min(1).max(4096) });

/** Exchanges a Turnstile widget token for a one-hour signed cookie. */
export async function POST(request: Request) {
  if (!turnstileEnabled()) return Response.json({ ok: true });
  const ip = clientIp(request);
  if (!(await rateLimit(`verify:${ip}`)).ok) {
    return Response.json({ error: "Too many attempts. Try again later." }, { status: 429 });
  }
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !(await verifyToken(parsed.data.token, ip))) {
    return Response.json({ error: "Verification failed. Please try again." }, { status: 403 });
  }
  const { value, maxAge } = makeCookie();
  const res = Response.json({ ok: true });
  res.headers.append("Set-Cookie", `${COOKIE}=${value}; Max-Age=${maxAge}; Path=/api; HttpOnly; Secure; SameSite=Lax`);
  return res;
}
