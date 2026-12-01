import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import JSZip from "jszip";
import { createSelfContainedEmbedder } from "./offline-html-assets";
import { createHtmlArchiveWriter } from "./offline-archive-storage";

class TestFileReader {
  result: string | null = null;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  readAsDataURL(blob: Blob) {
    void blob.arrayBuffer().then(buffer => { this.result = `data:${blob.type};base64,${Buffer.from(buffer).toString("base64")}`; this.onload?.(); });
  }
}

beforeEach(() => {
  vi.stubGlobal("window", { location: { origin: "https://smartygym.com" } });
  vi.stubGlobal("FileReader", TestFileReader);
});
afterEach(() => vi.unstubAllGlobals());

describe("offline workout HTML downloads", () => {
  it("puts 583 self-contained workout files in one ZIP with no media folder, fetching a repeated animation once", async () => {
    const bytes = new Uint8Array([71, 73, 70, 56, 57, 97]);
    const fetcher = vi.fn(async () => new Response(bytes, { headers: { "content-type": "image/gif" } }));
    vi.stubGlobal("fetch", fetcher);
    const offline = createSelfContainedEmbedder(() => false);
    const archive = await createHtmlArchiveWriter("offline");
    for (let index = 0; index < 583; index++) {
      const media = await offline.embed(`https://media.example/demo.gif?token=${index}`);
      await archive.add({ name: "workout.html", html: `<img src="${media}">` });
    }
    const result = await archive.finish();
    const zip = await JSZip.loadAsync(await result.blob.arrayBuffer());
    const names = Object.keys(zip.files);
    expect(result.filename).toBe("offline.zip");
    expect(names).toHaveLength(583);
    expect(names.every(name => name.endsWith(".html"))).toBe(true);
    const embedded = `data:image/gif;base64,${Buffer.from(bytes).toString("base64")}`;
    expect(await zip.file("001-workout.html")?.async("string")).toBe(`<img src="${embedded}">`);
    expect(await zip.file("583-workout.html")?.async("string")).toBe(`<img src="${embedded}">`);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("refuses missing media and cancelled preparation rather than returning a partial file", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("missing", { status: 404 })));
    await expect(createSelfContainedEmbedder(() => false).embed("/missing.gif")).rejects.toThrow("could not be downloaded");
    await expect(createSelfContainedEmbedder(() => true).embed("/demo.gif")).rejects.toThrow("cancelled");
  });
});
