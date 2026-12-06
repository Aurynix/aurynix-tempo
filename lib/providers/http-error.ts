/** Short, visitor-safe reason for a failed provider call (full bodies go to server logs only). */
export async function httpError(res: Response): Promise<Error> {
  const body = (await res.text()).replace(/\s+/g, " ").slice(0, 300);
  console.error(`provider HTTP ${res.status}: ${body}`);
  const reason =
    res.status === 429
      ? "rate limit or quota reached"
      : res.status === 401 || res.status === 403
        ? "key rejected or no access to this model"
        : res.status >= 500
          ? "provider error"
          : "request rejected";
  return new Error(`HTTP ${res.status}: ${reason}`);
}
