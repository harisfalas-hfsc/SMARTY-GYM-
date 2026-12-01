import { documentImageDimensions } from "./workout-document-media";
import { blobDataUrl } from "./exercise-card-export";
import type { OfflineArchiveStore } from "./offline-archive-storage";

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

const MIME_TYPES = new Set(["image/gif", "image/jpeg", "image/png", "image/webp", "image/svg+xml", "image/avif"]);
type CachedMedia = { data: Uint8Array<ArrayBuffer> | File; mime: string };

/**
 * Every workout HTML gets its own embedded copy of each picture and animation,
 * so each file works alone (no media folder). Downloaded bytes are kept once on
 * browser-private disk when available, so repeated exercises are fetched once
 * and only the workout currently being written is held as text in memory.
 */
export function createSelfContainedEmbedder(cancelled: () => boolean, store?: OfflineArchiveStore) {
  const cache = new Map<string, Promise<CachedMedia>>();
  let sequence = 0;
  const load = (src: string, cover: boolean): Promise<CachedMedia> => {
    const url = new URL(src, window.location.origin);
    if (!["https:", "http:"].includes(url.protocol)) return Promise.reject(new Error("Unsupported picture source."));
    // Signed URLs may rotate; the underlying media path is the identity.
    const key = `${cover ? "cover:" : ""}${url.origin}${url.pathname}`;
    const existing = cache.get(key);
    if (existing) return existing;
    const number = ++sequence;
    const pending = (async (): Promise<CachedMedia> => {
      if (cancelled()) throw new Error("Download cancelled.");
      const response = await fetch(url.href);
      if (!response.ok) throw new Error("An offline picture could not be downloaded. Please retry.");
      const mime = response.headers.get("content-type")?.split(";")[0]?.trim() ?? "";
      if (!MIME_TYPES.has(mime)) throw new Error("An offline demonstration is not a supported image.");
      // Only cover photos are resized; exercise animations keep every original frame.
      const bytes = new Uint8Array(await (cover ? (await compressedCover(await response.blob())).arrayBuffer() : response.arrayBuffer()));
      if (cancelled()) throw new Error("Download cancelled.");
      if (!bytes.length) throw new Error("An offline picture is empty. Please retry.");
      return { data: store ? await store.save(`media-${number}`, bytes) : bytes, mime: cover ? "image/jpeg" : mime };
    })();
    pending.catch(() => cache.delete(key));
    cache.set(key, pending);
    return pending;
  };
  const embed = async (src: string, cover: boolean) => {
    if (src.startsWith("data:image/")) return src;
    const { data, mime } = await load(src, cover);
    if (cancelled()) throw new Error("Download cancelled.");
    return blobDataUrl(new Blob([data], { type: mime }));
  };
  return { embed: (src: string) => embed(src, false), embedCover: (src: string) => embed(src, true) };
}
