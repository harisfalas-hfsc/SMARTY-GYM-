import { Zip, ZipDeflate, ZipPassThrough, strToU8 } from "fflate";

export type OfflineAsset = Uint8Array | File;
export type OfflineArchiveStore = {
  save: (name: string, bytes: Uint8Array) => Promise<File>;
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
        try { await writer.write(new Uint8Array(bytes).buffer); await writer.close(); }
        catch (error) { await writer.abort(); throw error; }
        return handle.getFile();
      },
      dispose: async () => { await root.removeEntry(name, { recursive: true }).catch(() => {}); },
    };
  } catch { return null; }
}

/** Write one entry at a time, with backpressure; no complete in-memory ZIP. */
export async function offlineArchive(
  files: readonly { name: string; html: string }[],
  assets: ReadonlyMap<string, OfflineAsset>,
  name: string,
  progress?: (percent: number) => void,
  store?: OfflineArchiveStore,
) {
  const handle = store ? await store.directory.getFileHandle("download.zip", { create: true }) : null;
  const writer = handle ? await handle.createWritable() : null;
  const chunks: ArrayBuffer[] = [];
  let writes = Promise.resolve();
  let failure: Error | null = null;
  const zip = new Zip((error, data) => {
    if (error) { failure = error; return; }
    const buffer = new Uint8Array(data).buffer;
    if (writer) writes = writes.then(() => writer.write(buffer)).catch(error => { failure = error instanceof Error ? error : new Error("Offline archive could not be saved."); });
    else chunks.push(buffer);
  });
  let completed = 0;
  const total = files.length + assets.size + 1;
  const finishEntry = async () => {
    await writes;
    if (failure) throw failure;
    progress?.(++completed / total * 100);
  };
  try {
    for (const [index, file] of files.entries()) {
      const entry = new ZipDeflate(`${String(index + 1).padStart(3, "0")}-${file.name}`, { level: 3 });
      zip.add(entry); entry.push(strToU8(file.html), true);
      await finishEntry();
    }
    for (const [path, asset] of assets) {
      const entry = new ZipPassThrough(path);
      zip.add(entry);
      entry.push(asset instanceof Uint8Array ? asset : new Uint8Array(await asset.arrayBuffer()), true);
      await finishEntry();
    }
    const readme = new ZipDeflate("READ-ME.txt", { level: 3 });
    zip.add(readme);
    readme.push(strToU8("SMARTYGYM offline workouts\n\nExtract the entire ZIP first. Keep the HTML files beside the media folder. Open a workout HTML file in a browser. The player, timers and local animations need no internet.\n\nSome phone file-preview apps do not run HTML players; use a browser or HTML viewer that supports JavaScript and local folders. No workout activity is saved to your account.\n"), true);
    await finishEntry();
    zip.end(); await writes;
    if (failure) throw failure;
    if (writer) await writer.close();
    return { blob: handle ? await handle.getFile() : new Blob(chunks, { type: "application/zip" }), filename: `${name}.zip` };
  } catch (error) {
    zip.terminate();
    await writer?.abort().catch(() => {});
    throw error;
  }
}