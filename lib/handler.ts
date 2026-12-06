import "server-only";
import { RunRequest, type Attempt } from "./schemas";

/** Missing/invalid server config: safe to show the message to the visitor. */
export class ConfigError extends Error {
  override name = "ConfigError";
}

/** Shared POST wrapper: zod-validate the body, run, and turn failures into friendly JSON. */
export function runHandler<T>(run: (req: RunRequest) => Promise<T>) {
  return async function POST(request: Request): Promise<Response> {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: "Body must be JSON" }, { status: 400 });
    }
    const parsed = RunRequest.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }
    try {
      return Response.json(await run(parsed.data));
    } catch (err) {
      console.error(err);
      if (err instanceof Error && err.name === "ConfigError") {
        return Response.json({ error: err.message }, { status: 503 });
      }
      if (err instanceof Error && err.name === "AllProvidersFailedError") {
        const attempts = (err as Error & { attempts: Attempt[] }).attempts;
        return Response.json({ error: "Every model provider is unavailable right now.", attempts }, { status: 502 });
      }
      const timeout = err instanceof Error && err.name === "TimeoutError";
      return Response.json(
        { error: timeout ? "The model took too long to answer." : "The model provider is unavailable right now." },
        { status: 502 },
      );
    }
  };
}
