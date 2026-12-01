import { Zip, ZipDeflate, strToU8 } from "fflate";

export type OfflineArchiveStore = {
  save: (name: string, bytes: Uint8Array<ArrayBuffer>) => Promise<File>;
  directory: FileSystemDirectoryHandle;
  dispose: () => Promise<void>;
};

/** Browser-private scratch files; never upload exported prescriptions anywhere. */
export async function createOfflineArchiveStore(): Promise<OfflineArchiveStore | null> {
  if (typeof navigator === "undefined" || !navigator.storage?.getDirectory) return null;
  try {
    const root = await navigator.storage.getDirectory();
    const name = `smarty-offline-${crypto.randomUUID()}`;
    const directory = await root.getDirectoryHandle(name, { create: true });
    return {
      directory,
      save: async (path, bytes) => {
        const handle = await directory.getFileHandle(path, { create: true });
        const writer = await handle.createWritable();
        try { await writer.write(bytes.buffer); await writer.close(); }
        catch (error) { await writer.abort(); throw error; }
        return handle.getFile();
      },
      dispose: async () => { await root.removeEntry(name, { recursive: true }).catch(() => {}); },
    };
  } catch { return null; }
}

/**
 * ZIP of self-contained HTML files, written one file at a time: each workout is
 * added, flushed to browser-private disk (when available) and released before
 * the next one is prepared. No complete in-memory archive.
 */
export async function createHtmlArchiveWriter(name: string, store?: OfflineArchiveStore) {
  const handle = store ? await store.directory.getFileHandle("download.zip", { create: true }) : null;
  const writer = handle ? await handle.createWritable() : null;
  const chunks: ArrayBuffer[] = [];
  let writes = Promise.resolve();
  let failure: Error | null = null;
  let count = 0;
  const zip = new Zip((error, data) => {
    if (error) { failure = error; return; }
    const buffer = new Uint8Array(data).buffer;
    if (writer) writes = writes.then(() => writer.write(buffer)).catch(error => { failure = error instanceof Error ? error : new Error("The archive could not be saved."); });
    else chunks.push(buffer);
  });
  const settle = async () => { await writes; if (failure) throw failure; };
  return {
    get count() { return count; },
    add: async (file: { name: string; html: string }) => {
      const entry = new ZipDeflate(`${String(++count).padStart(3, "0")}-${file.name}`, { level: 1 });
      zip.add(entry);
      entry.push(strToU8(file.html), true);
      await settle();
    },
    finish: async () => {
      zip.end(); await settle();
      if (writer) await writer.close();
      return { blob: handle ? await handle.getFile() : new Blob(chunks, { type: "application/zip" }), filename: `${name}.zip` };
    },
    abort: async () => { zip.terminate(); await writer?.abort().catch(() => {}); },
  };
}
