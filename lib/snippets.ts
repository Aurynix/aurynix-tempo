/**
 * Copyable code for lesson 10: the same request this site's gateway adapter sends
 * (lib/decision/vercel-gateway.ts), as TypeScript and Python. Pure functions so they can be tested.
 */

/** The gateway calls noul "boolean" (the adapter does the same mapping). */
export function forGateway(questions: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(questions).map(([k, v]) => [k, (v as { type: string }).type === "noul" ? { ...(v as object), type: "boolean" } : v]),
  );
}

const indent = (s: string, n: number) => s.replace(/\n/g, "\n" + " ".repeat(n));

export function snippets(message: string, questions: Record<string, unknown>): { ts: string; py: string } {
  const q = forGateway(questions);
  const first = Object.keys(q)[0] ?? "my_question";

  const ts = `// Server-side only (Node 18+, a Next.js route handler, a worker…). Never ship the key to a browser.
const res = await fetch("https://ai-gateway.vercel.sh/v1/evaluate", {
  method: "POST",
  headers: {
    Authorization: \`Bearer \${process.env.AI_GATEWAY_API_KEY}\`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    model: "typesafe-ai/jev",
    state: { message: ${JSON.stringify(message)} },
    questions: ${indent(JSON.stringify(q, null, 2), 4)},
  }),
  signal: AbortSignal.timeout(10_000),
});
if (!res.ok) throw new Error(\`Jev request failed: \${res.status}\`);
const { answers } = await res.json();
// boolean → answers.x.probability · choice → answers.x.choice / .probabilities · score → answers.x.score
console.log(answers.${first});`;

  const py = `# Server-side only. pip install requests
import os
import requests

res = requests.post(
    "https://ai-gateway.vercel.sh/v1/evaluate",
    headers={"Authorization": f"Bearer {os.environ['AI_GATEWAY_API_KEY']}"},
    json={
        "model": "typesafe-ai/jev",
        "state": {"message": ${JSON.stringify(message)}},
        "questions": ${indent(JSON.stringify(q, null, 4), 8)},
    },
    timeout=10,
)
res.raise_for_status()
answers = res.json()["answers"]
# boolean → answers[x]["probability"] · choice → ["choice"] / ["probabilities"] · score → ["score"]
print(answers["${first}"])`;

  return { ts, py };
}
