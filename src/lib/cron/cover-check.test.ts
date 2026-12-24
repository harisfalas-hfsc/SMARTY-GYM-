import { describe, expect, it } from "vitest";
import { coverAnswer } from "./cover-check";

describe("blog cover check", () => {
  it("asks for the first byte only and accepts a partial answer", async () => {
    let range: string | null = null;
    const fake = (async (_url: RequestInfo | URL, init?: RequestInit) => {
      range = new Headers(init?.headers).get("Range");
      return new Response("x", { status: 206 });
    }) as typeof fetch;
    expect(await coverAnswer("https://example.test/a.png", fake)).toBe("ok");
    expect(range).toBe("bytes=0-0");
  });

  it("reports a missing picture with its status", async () => {
    const fake = (async () => new Response("", { status: 404 })) as typeof fetch;
    expect(await coverAnswer("https://example.test/a.png", fake)).toBe("HTTP 404");
  });

  it("calls a picture that never answers slow, not broken", async () => {
    const fake = (() => new Promise<Response>(() => undefined)) as typeof fetch;
    expect(await coverAnswer("https://example.test/a.png", fake, 20)).toBe("slow");
  });

  it("reports a connection failure as unreachable", async () => {
    const fake = (async () => {
      throw new Error("network");
    }) as typeof fetch;
    expect(await coverAnswer("https://example.test/a.png", fake)).toBe("unreachable");
  });
});
