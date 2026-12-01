import { useRef, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { createAssetEmbedder, packageHtmlFiles, type HtmlExportFile } from "@/lib/standalone-html";
import { deliverExerciseFile } from "@/lib/exercise-card-export";
import { withExportDeadline, withExportProgress } from "@/lib/export-timing";

/** Linked files point pictures at permanent smartygym.com addresses instead of embedding them. */
export const LINKED_MEDIA_ORIGIN = "https://smartygym.com";
export const linkedMedia = (src: string) => Promise.resolve(src.startsWith("data:") ? src : new URL(src, LINKED_MEDIA_ORIGIN).href);

export function HtmlDownloadButton({ count, disabled, load, filename, label = "Download HTML", allowLinked = false }: {
  count: number; disabled?: boolean; filename: string; label?: string; allowLinked?: boolean;
  load: (report: (message: string) => void, embed: (src: string) => Promise<string>, cancelled: () => boolean, linked: boolean) => Promise<HtmlExportFile[]>;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState<{ blob: Blob; filename: string } | null>(null);
  const [choosing, setChoosing] = useState(false);
  const generation = useRef(0);
  async function prepare(linked: boolean) {
    const run = ++generation.current;
    setChoosing(false); setOpen(true); setBusy(true); setReady(null); setError(null); setStatus("Preparing HTML…");
    try {
      const fetchAsset = createAssetEmbedder();
      const embed = linked ? linkedMedia : (src: string) => withExportDeadline(fetchAsset(src), "A picture took too long to download. Please retry.", 20_000);
      const files = await withExportProgress(
        report => load(report, embed, () => run !== generation.current, linked),
        message => { if (run === generation.current) setStatus(message); },
        "HTML preparation stopped responding. Please retry or select a smaller batch.",
        60_000,
      );
      if (run !== generation.current) return;
      // Keep browser packaging bounded. No silent truncation or partial successful downloads.
      if (files.reduce((size, file) => size + file.html.length, 0) > 180_000_000) throw new Error("This selection is too large for one download. Select fewer items and download in batches.");
      setStatus("Packaging HTML…");
      const file = await withExportDeadline(packageHtmlFiles(files, filename), "Packaging took too long. Please select a smaller batch.", 60_000);
      if (run === generation.current) { setReady(file); setStatus(`${files.length} ${files.length === 1 ? "HTML file" : "HTML files"} ready`); }
    } catch (e) { if (run === generation.current) setError(e instanceof Error ? e.message : "Could not prepare this download."); }
    finally { if (run === generation.current) setBusy(false); }
  }
  return <>
    <Button variant="outline" size="sm" disabled={disabled || count === 0 || busy} onClick={() => { if (allowLinked) { setOpen(true); setChoosing(true); setReady(null); setError(null); setStatus("Choose how animations are included."); } else void prepare(false); }}><Download className="mr-1 h-4 w-4" />{label} ({count})</Button>
    <Dialog open={open} onOpenChange={value => { setOpen(value); if (!value) { generation.current++; setBusy(false); setReady(null); setChoosing(false); } }}>
      <DialogContent className="max-w-md"><DialogTitle>HTML download</DialogTitle><DialogDescription aria-live="polite">{status}</DialogDescription>
        {choosing && <div className="grid gap-2">
          <Button onClick={() => void prepare(true)}>Linked animations (fast, any amount)</Button>
          <p className="text-xs text-muted-foreground">Small files; animations play from smartygym.com when opened with internet.</p>
          <Button variant="outline" onClick={() => void prepare(false)}>Embedded animations (offline)</Button>
          <p className="text-xs text-muted-foreground">Works without internet; best for single workouts or small batches.</p>
        </div>}
        {busy && <Loader2 className="h-6 w-6 animate-spin text-primary" />}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {busy && <Button variant="outline" onClick={() => { generation.current++; setBusy(false); setOpen(false); }}>Cancel</Button>}
        {ready && <Button onClick={() => { void deliverExerciseFile(ready.blob, ready.filename).then(() => { setOpen(false); setReady(null); generation.current++; }).catch(() => setError("The file could not be saved. Please try again.")); }}><Download className="mr-2 h-4 w-4" />Download {ready.filename.endsWith(".zip") ? "ZIP" : "HTML"}</Button>}
      </DialogContent>
    </Dialog>
  </>;
}