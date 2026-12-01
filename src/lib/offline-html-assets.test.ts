import { afterEach, describe, expect, it, vi } from "vitest";
import JSZip from "jszip";
import { createOfflineAssets } from "./offline-html-assets";
import { packageHtmlFiles } from "./standalone-html";

afterEach(() => vi.unstubAllGlobals());
describe("full-library offline media", () => {
  it("keeps all 583 workouts while storing repeated animation bytes only once", async () => {
    vi.stubGlobal("window", { location: { origin: "https://smartygym.com" } });
    const bytes = new Uint8Array([71, 73, 70, 56, 57, 97]);
    const fetcher = vi.fn(async () => new Response(bytes, { headers: { "content-type": "image/gif" } }));
    vi.stubGlobal("fetch", fetcher);
    const offline = createOfflineAssets(() => false);
    const first = await offline.embed("https://media.example/demo.gif?token=first");
    const files = [];
    for (let index = 0; index < 583; index++) {
      const media = await offline.embed("https://media.example/demo.gif?token=second");
      expect(media).toBe(first);
      files.push({ name: "workout.html", html: `<img src="${media}">` });
    }
    const result = await packageHtmlFiles(files, "offline", offline.assets);
    const archive = await JSZip.loadAsync(await result.blob.arrayBuffer());
    expect(Object.keys(archive.files).filter(path => path.endsWith(".html"))).toHaveLength(583);
    expect(Object.keys(archive.files).filter(path => path.endsWith(".gif"))).toEqual([first]);
    expect(await archive.file(first)?.async("uint8array")).toEqual(bytes);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("refuses missing media and cancelled preparation rather than returning a partial archive", async () => {
    vi.stubGlobal("window", { location: { origin: "https://smartygym.com" } });
    vi.stubGlobal("fetch", vi.fn(async () => new Response("missing", { status: 404 })));
    await expect(createOfflineAssets(() => false).embed("/missing.gif")).rejects.toThrow("could not be downloaded");
    await expect(createOfflineAssets(() => true).embed("/demo.gif")).rejects.toThrow("cancelled");
  });
});