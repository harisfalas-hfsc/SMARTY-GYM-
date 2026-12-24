/**
 * Asks whether a stored picture answers, without downloading it: only the
 * first byte is requested and the rest of the answer is released at once.
 * A picture that does not answer in time is "slow", never "broken", so a busy
 * moment cannot be reported as a missing cover.
 */
export type CoverAnswer = "ok" | "slow" | `HTTP ${number}` | "unreachable";

export const COVER_TIMEOUT_MS = 8_000;

export async function coverAnswer(
  url: string,
  fetchImpl: typeof fetch = fetch,
  timeoutMs: number = COVER_TIMEOUT_MS,
): Promise<CoverAnswer> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const slow = new Promise<CoverAnswer>((resolve) => {
    timer = setTimeout(() => {
      controller.abort();
      resolve("slow");
    }, timeoutMs);
  });
  const ask = (async (): Promise<CoverAnswer> => {
    try {
      const res = await fetchImpl(url, {
        method: "GET",
        headers: { Range: "bytes=0-0" },
        signal: controller.signal,
      });
      // Release the connection straight away; the picture itself is not needed.
      await res.body?.cancel().catch(() => undefined);
      return res.ok ? "ok" : `HTTP ${res.status}`;
    } catch {
      return controller.signal.aborted ? "slow" : "unreachable";
    }
  })();
  try {
    return await Promise.race([ask, slow]);
  } finally {
    clearTimeout(timer);
  }
}
