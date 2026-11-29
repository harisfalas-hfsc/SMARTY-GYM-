import { withExportDeadline } from "./export-timing";

// Per-workout resources: never retain the whole collection's decoded pictures.
export function createDocumentMedia() {
  const urls: string[] = [];
  const cache = new Map<string, Promise<string>>();
  const embed = (src: string): Promise<string> => {
    const existing = cache.get(src);
    if (existing) return existing;
    const pending = withExportDeadline((async () => {
      const url = new URL(src, window.location.origin);
      if (!["http:", "https:", "data:", "blob:"].includes(url.protocol)) throw new Error("Unsupported picture source.");
      const response = await fetch(url.href);
      if (!response.ok) throw new Error("A workout picture could not be downloaded. Please retry.");
      const blob = await response.blob();
      if (!blob.type.startsWith("image/")) throw new Error("A workout picture is not an image.");
      const source = URL.createObjectURL(blob);
      const image = new Image();
      try {
        image.src = source;
        await image.decode();
        const dimensions = documentImageDimensions(image.naturalWidth, image.naturalHeight);
        const canvas = document.createElement("canvas");
        canvas.width = dimensions.width; canvas.height = dimensions.height;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("A workout picture could not be prepared.");
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const compressed = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error("A workout picture could not be prepared.")), "image/jpeg", 0.82));
        canvas.width = canvas.height = 0;
        const result = URL.createObjectURL(compressed);
        urls.push(result);
        return result;
      } finally { image.removeAttribute("src"); URL.revokeObjectURL(source); }
    })(), "A workout picture took too long to download. Please retry.", 20_000);
    cache.set(src, pending);
    return pending;
  };
  return { embed, dispose: () => { urls.forEach(url => URL.revokeObjectURL(url)); urls.length = 0; cache.clear(); } };
}

export function documentImageDimensions(width: number, height: number) {
  if (width <= 0 || height <= 0) throw new Error("A workout picture has invalid dimensions.");
  const scale = Math.min(1, 1248 / width, 1248 / height);
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

export async function* documentStream<T, H>(
  rows: readonly T[],
  prepare: (row: T, index: number) => Promise<{ host: H; dispose: () => void }>,
  cancelled: () => boolean = () => false,
): AsyncGenerator<H> {
  for (const [index, row] of rows.entries()) {
    if (cancelled()) throw new Error("Download cancelled.");
    const resource = await prepare(row, index);
    try {
      if (cancelled()) throw new Error("Download cancelled.");
      yield resource.host;
    } finally { resource.dispose(); }
  }
}
