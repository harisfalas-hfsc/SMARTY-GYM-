import { useEffect, useRef, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { createAssetEmbedder, packageHtmlFiles, type HtmlExportFile } from "@/lib/standalone-html";
import { deliverExerciseFile } from "@/lib/exercise-card-export";
import { withExportDeadline, withExportProgress } from "@/lib/export-timing";
import { createSelfContainedEmbedder } from "@/lib/offline-html-assets";
import { createHtmlArchiveWriter, createOfflineArchiveStore } from "@/lib/offline-archive-storage";

/** Linked files point pictures at permanent smartygym.com addresses instead of embedding them. */
export const LINKED_MEDIA_ORIGIN = "https://smartygym.com";
/** Characters of HTML per ZIP part (~1.5 GB), well under the 4 GB standard ZIP limit. */
const PART_LIMIT = 1_500_000_000;
export const linkedMedia = (src: string) => Promise.resolve(src.startsWith("data:") ? src : new URL(src, LINKED_MEDIA_ORIGIN).href);

/** When emit is given, write each file with it (one at a time) instead of returning it. */
export type HtmlEmit = (file: HtmlExportFile) => Promise<void>;

export function HtmlDownloadButton({ count, disabled, load, filename, label = "Download HTML", allowLinked = false }: {
  count: number; disabled?: boolean; filename: string; label?: string; allowLinked?: boolean;
  load: (report: (message: string) => void, embed: (src: string) => Promise<string>, cancelled: () => boolean, linked: boolean, emit?: HtmlEmit) => Promise<HtmlExportFile[]>;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState<{ blob: Blob; filename: string } | null>(null);
  const [parts, setParts] = useState<{ blob: Blob; filename: string; range: string }[]>([]);
  const [choosing, setChoosing] = useState(false);
  const generation = useRef(0);
  const cleanup = useRef<(() => Promise<void>) | null>(null);
  useEffect(() => () => { generation.current++; const dispose = cleanup.current; cleanup.current = null; void dispose?.(); }, []);
  function release() { const dispose = cleanup.current; cleanup.current = null; void dispose?.(); }
  async function prepare(linked: boolean) {
    const run = ++generation.current;
    setChoosing(false); setOpen(true); setBusy(true); setReady(null); setParts([]); setError(null); setStatus("Preparing HTML…");
    release();
    const partStores: { dispose: () => Promise<void> }[] = [];
    // Offline batches: every workout is its own self-contained HTML, written into the ZIP one by one.
    const streaming = !linked && allowLinked && count > 1;
    const store = streaming ? await createOfflineArchiveStore() : null;
    let archive: Awaited<ReturnType<typeof createHtmlArchiveWriter>> | null = null;
    let retained = false;
    try {
      const fetchAsset = createAssetEmbedder();
      const cancelled = () => run !== generation.current;
      const offline = streaming ? createSelfContainedEmbedder(cancelled, store ?? undefined) : null;
      const embed = Object.assign(linked ? linkedMedia : (src: string) => withExportDeadline((offline?.embed ?? fetchAsset)(src), "A picture took too long to download. Please retry.", 20_000), offline ? { cover: (src: string) => withExportDeadline(offline.embedCover(src), "A cover took too long to prepare. Please retry.", 20_000) } : {});
      // Each ZIP part stays far below the 4 GB limit standard ZIP readers (Windows) accept.
      let partNumber = 0, partSize = 0, partStart = 0, written = 0;
      const openPart = async () => {
        partNumber++; partSize = 0; partStart = written + 1;
        const partStore = streaming ? await createOfflineArchiveStore() : null;
        if (partStore) partStores.push(partStore);
        archive = await createHtmlArchiveWriter(`${filename}-part-${String(partNumber).padStart(2, "0")}`, partStore ?? undefined);
      };
      const closePart = async () => {
        if (!archive || !archive.count) return;
        const done = await archive.finish();
        const part = { ...done, range: `Workouts ${partStart}–${written}` };
        archive = null;
        if (run !== generation.current) return;
        setParts(list => [...list, part]);
        void deliverExerciseFile(part.blob, part.filename).catch(() => {});
      };
      if (streaming) await openPart();
      const emit: HtmlEmit | undefined = streaming ? async file => {
        if (cancelled()) throw new Error("Download cancelled.");
        if (partSize > 0 && partSize + file.html.length > PART_LIMIT) { await closePart(); await openPart(); }
        await archive!.add(file); written++; partSize += file.html.length;
        setStatus(`Part ${partNumber}: ${written} workouts prepared…`);
      } : undefined;
      const files = await withExportProgress(
        report => load(report, embed, cancelled, linked, emit),
        message => { if (run === generation.current) setStatus(message); },
        "HTML preparation stopped responding. Please retry or select a smaller batch.",
        60_000,
      );
      if (run !== generation.current) return;
      let file: { blob: Blob; filename: string };
      let total: number;
      if (emit) {
        for (const extra of files) await emit(extra);
        if (!written) throw new Error("Select at least one item.");
        setStatus("Finishing last ZIP part…");
        await closePart();
        if (run === generation.current) { retained = true; cleanup.current = async () => { await Promise.all(partStores.map(p => p.dispose())); await store?.dispose(); }; setStatus(`All ${written} self-contained HTML workouts saved in ${partNumber} ZIP ${partNumber === 1 ? "file" : "parts"}. If a part did not save, tap it below.`); }
        return;
      } else {
        // Keep browser packaging bounded. No silent truncation or partial successful downloads.
        if (files.reduce((size, item) => size + item.html.length, 0) > 180_000_000) throw new Error("This selection is too large for one download. Select fewer items and download in batches.");
        setStatus("Packaging HTML…");
        file = await withExportProgress(report => packageHtmlFiles(files, filename, percent => {
          if (cancelled()) throw new Error("Download cancelled.");
          report(`Packaging HTML… ${Math.round(percent)}%`);
        }), message => { if (!cancelled()) setStatus(message); }, "Packaging stopped responding. Please retry.", 60_000);
        total = files.length;
      }
      if (run === generation.current) { retained = true; cleanup.current = store?.dispose ?? null; setReady(file); setStatus(`${total} ${total === 1 ? "HTML file" : "self-contained HTML files"} ready`); }
    } catch (e) { await (archive as Awaited<ReturnType<typeof createHtmlArchiveWriter>> | null)?.abort(); await Promise.all(partStores.map(p => p.dispose())); if (run === generation.current) setError(e instanceof Error ? e.message : "Could not prepare this download."); }
    finally { if (!retained) await store?.dispose(); if (run === generation.current) setBusy(false); }
  }
  return <>
    <Button variant="outline" size="sm" disabled={disabled || count === 0 || busy} onClick={() => { if (allowLinked) { setOpen(true); setChoosing(true); setReady(null); setError(null); setStatus("Choose how animations are included."); } else void prepare(false); }}><Download className="mr-1 h-4 w-4" />{label} ({count})</Button>
    <Dialog open={open} onOpenChange={value => { setOpen(value); if (!value) { generation.current++; setBusy(false); setReady(null); setParts([]); setChoosing(false); release(); } }}>
      <DialogContent className="max-w-md"><DialogTitle>HTML download</DialogTitle><DialogDescription aria-live="polite">{status}</DialogDescription>
        {choosing && <div className="grid gap-2">
          <Button onClick={() => void prepare(true)}>Linked animations (fast, any amount)</Button>
          <p className="text-xs text-muted-foreground">Small files; animations play from smartygym.com when opened with internet.</p>
          <Button variant="outline" onClick={() => void prepare(false)}>Offline player & animations</Button>
          <p className="text-xs text-muted-foreground">Every workout is its own complete HTML file with its pictures, animations and player inside — no extra folders. Several workouts are saved one by one into ZIP parts (Part 01, Part 02…), each small enough for Windows to open; large selections take longer.</p>
        </div>}
        {busy && <Loader2 className="h-6 w-6 animate-spin text-primary" />}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {parts.length > 0 && <div className="grid max-h-60 gap-2 overflow-y-auto">{parts.map(part => <Button key={part.filename} variant="outline" size="sm" onClick={() => void deliverExerciseFile(part.blob, part.filename)}><Download className="mr-2 h-4 w-4" />{part.filename} · {part.range}</Button>)}</div>}
        {busy && <Button variant="outline" onClick={() => { generation.current++; setBusy(false); setOpen(false); }}>Cancel</Button>}
        {ready && <Button onClick={() => { void deliverExerciseFile(ready.blob, ready.filename).then(() => { setOpen(false); setReady(null); generation.current++; const dispose = cleanup.current; cleanup.current = null; setTimeout(() => { void dispose?.(); }, 60_000); }).catch(() => setError("The file could not be saved. Please try again.")); }}><Download className="mr-2 h-4 w-4" />Download {ready.filename.endsWith(".zip") ? "ZIP" : "HTML"}</Button>}
      </DialogContent>
    </Dialog>
  </>;
}