/**
 * Bidi isolation for English terms inside Arabic text.
 *
 * In an RTL paragraph, a Latin run such as "System 1" or "choice" is not isolated by default, so
 * neighbouring punctuation and Arabic letters get reordered with it ("(System (1", "scoreو choiceو").
 * Wrapping each run in LRI … PDI (U+2066 … U+2069) is the plain-text form of <bdi dir="ltr">: the
 * same Unicode rule, but it also works where tags can't go (title tooltips, aria-labels, <title>).
 *
 * A run starts with a Latin letter and may contain letters, digits, spaces and . _ - / + & '
 * (so "System 1", "gemini-2.5-flash-lite", "Pro" are one run each). Template placeholders like
 * {n} are left alone so fill()/replace() still find them.
 */
const LRI = "⁦";
const PDI = "⁩";
const LATIN_RUN = /(?<![{\w⁦])[A-Za-z](?:[A-Za-z0-9_.\-/+&' ]*[A-Za-z0-9])?(?![\w}])/g;

export const isolateLatin = (s: string): string => s.replace(LATIN_RUN, (m) => `${LRI}${m}${PDI}`);

/**
 * Applies isolateLatin to every string in a dictionary object. Keys listed in `skip` are copied
 * unchanged: they hold messages sent to the models or used as lookup keys for recorded runs.
 */
export function isolateDict<T>(value: T, skip: ReadonlySet<string> = new Set()): T {
  const walk = (v: unknown): unknown => {
    if (typeof v === "string") return isolateLatin(v);
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, skip.has(k) ? x : walk(x)]));
    return v;
  };
  return walk(value) as T;
}
