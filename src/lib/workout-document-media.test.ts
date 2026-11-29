import { describe, expect, it } from "vitest";
import { documentImageDimensions, documentStream } from "./workout-document-media";

describe("bounded workout document preparation", () => {
  it("exports all 583 workouts while retaining only one prepared workout", async () => {
    let active = 0, maximum = 0, disposed = 0;
    const rows = Array.from({ length: 583 }, (_, index) => index);
    const stream = documentStream(rows, async row => {
      active++; maximum = Math.max(maximum, active);
      return { host: row, dispose: () => { active--; disposed++; } };
    });
    const exported: number[] = [];
    for await (const host of stream) exported.push(host);
    expect(exported).toEqual(rows);
    expect(maximum).toBe(1);
    expect(active).toBe(0);
    expect(disposed).toBe(583);
  });
  it("releases pictures when document creation fails", async () => {
    let disposed = 0;
    const stream = documentStream([1, 2], async host => ({ host, dispose: () => { disposed++; } }));
    await expect((async () => { for await (const host of stream) { if (host === 1) throw new Error("Packing failed"); } })()).rejects.toThrow("Packing failed");
    expect(disposed).toBe(1);
  });
  it("stops cancelled exports and releases the current workout", async () => {
    let cancelled = false, disposed = 0;
    const stream = documentStream([1, 2], async host => ({ host, dispose: () => { disposed++; } }), () => cancelled);
    expect((await stream.next()).value).toBe(1);
    cancelled = true;
    await expect(stream.next()).rejects.toThrow("Download cancelled");
    expect(disposed).toBe(1);
  });
  it("bounds photos to 1248 pixels while preserving their aspect ratio", () => {
    expect(documentImageDimensions(6000, 4000)).toEqual({ width: 1248, height: 832 });
    expect(documentImageDimensions(4000, 6000)).toEqual({ width: 832, height: 1248 });
    expect(documentImageDimensions(320, 240)).toEqual({ width: 320, height: 240 });
    expect(() => documentImageDimensions(0, 100)).toThrow("invalid dimensions");
  });
});
