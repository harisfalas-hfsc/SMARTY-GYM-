import { documentImageDimensions } from "./workout-document-media";
import type { OfflineAsset, OfflineArchiveStore } from "./offline-archive-storage";

async function compressedCover(blob: Blob): Promise<Blob> {
  const source = URL.createObjectURL(blob);
  const image = new Image();
  const canvas = document.createElement("canvas");
  try {
    image.src = source;
    await image.decode();
    const dimensions = documentImageDimensions(image.naturalWidth, image.naturalHeight);
    canvas.width = dimensions.width; canvas.height = dimensions.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("An offline cover could not be prepared.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error("An offline cover could not be prepared.")), "image/jpeg", 0.82));
  } finally {
    image.removeAttribute("src"); URL.revokeObjectURL(source);
    canvas.width = canvas.height = 0;
  }
}

/** Local binary assets shared by every HTML page in one offline archive. */
export function createOfflineAssets(cancelled: () => boolean, store?: OfflineArchiveStore) {
  const assets = new Map<string, OfflineAsset>();
  const sources = new Map<string, Promise<string>>();
  let sequence = 0;
  const prepare = (src: string, cover: boolean): Promise<string> => {
    if (src.startsWith("data:image/")) return Promise.resolve(src);
    const url = new URL(src, window.location.origin);
    if (!["https:", "http:"].includes(url.protocol)) return Promise.reject(new Error("Unsupported picture source."));
    // Signed URLs may rotate; the underlying media path is the identity.
    const key = `${cover ? "cover:" : ""}${url.origin}${url.pathname}`;
    const existing = sources.get(key);
    if (existing) return existing;
    const number = ++sequence;
    const pending = (async () => {
      if (cancelled()) throw new Error("Download cancelled.");
      const response = await fetch(url.href);
      if (!response.ok) throw new Error("An offline picture could not be downloaded. Please retry.");
      const mime = response.headers.get("content-type")?.split(";")[0]?.trim() ?? "";
      const extension = ({ "image/gif": "gif", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/svg+xml": "svg", "image/avif": "avif" } as Record<string, string>)[mime];
      if (!extension) throw new Error("An offline demonstration is not a supported image.");
      // Only cover photos are resized. Exercise demonstrations keep every
      // original animation frame and original media bytes.
      const bytes = new Uint8Array(await (cover ? (await compressedCover(await response.blob())).arrayBuffer() : response.arrayBuffer()));
      if (cancelled()) throw new Error("Download cancelled.");
      if (!bytes.length) throw new Error("An offline picture is empty. Please retry.");
      const path = `media/${String(number).padStart(4, "0")}.${cover ? "jpg" : extension}`;
      assets.set(path, store ? await store.save(path.replace("media/", ""), bytes) : bytes);
      return path;
    })();
    sources.set(key, pending);
    return pending;
  };
  return { assets, embed: (src: string) => prepare(src, false), embedCover: (src: string) => prepare(src, true) };
}