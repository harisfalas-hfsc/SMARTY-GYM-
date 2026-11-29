import { useRef, useState } from "react";
import { Download, FileDown, FileText, Loader2 } from "lucide-react";
import type { WorkoutRow } from "@/components/workout/WorkoutDisplay";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { createDocumentMedia, documentStream } from "@/lib/workout-document-media";
import { Switch } from "@/components/ui/switch";
import { deliverExerciseFile } from "@/lib/exercise-card-export";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { withExportDeadline, withExportProgress } from "@/lib/export-timing";

export function WorkoutDocumentDownloads({ count, disabled, filename, load, selected = false, menu = false }: {
  count: number; disabled?: boolean; filename: string; selected?: boolean;
  menu?: boolean;
  load: (report: (message: string) => void, cancelled: () => boolean) => Promise<WorkoutRow[]>;
}) {
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(""), [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState<{ blob: Blob; name: string } | null>(null);
  const generation = useRef(0);
  const [includePictures, setIncludePictures] = useState(true);
  const [format, setFormat] = useState<"pdf" | "docx">("docx");
  function configure(nextFormat: "pdf" | "docx") {
    setFormat(nextFormat); setReady(null); setError(null); setStatus(""); setOpen(true);
  }
  async function prepare(format: "pdf" | "docx") {
    const run = ++generation.current;
    const cancelled = () => run !== generation.current;
    setOpen(true); setBusy(true); setError(null); setReady(null); setStatus("Loading workouts…");
    try {
      const { prepareWorkoutDocument, workoutPdfDocument, workoutWordDocument } = await withExportDeadline(import("@/lib/workout-document-export"), "Download tools took too long to load. Please retry.");
      const report = (message: string) => { if (!cancelled()) setStatus(message); };
      const workouts = await withExportProgress(progress => load(progress, cancelled), report, "Workouts stopped loading. Please retry or select a smaller batch.");
      if (!workouts.length) throw new Error("No workouts selected.");
      const hosts = documentStream(workouts, async (workout, index) => {
        report(`Preparing workout ${index + 1} of ${workouts.length}…`);
        const media = createDocumentMedia();
        try {
          const host = await prepareWorkoutDocument(workout, media.embed, includePictures);
          return { host, dispose: () => { host.replaceChildren(); media.dispose(); } };
        } catch (error) { media.dispose(); throw error; }
      }, cancelled);
      const blob = await withExportProgress(progress => format === "docx"
        ? workoutWordDocument(hosts, progress, cancelled)
        : workoutPdfDocument(hosts, progress, cancelled, "Workouts", workouts.length), report, "Document preparation stopped. Please retry.", 120_000);
      if (!cancelled()) { setReady({ blob, name: `${filename}.${format}` }); setStatus(`${workouts.length} workouts ready`); }
    } catch (e) { if (!cancelled()) setError(e instanceof Error ? e.message : "The download could not be prepared."); }
    finally { if (!cancelled()) setBusy(false); }
  }
  const label = count === 1 ? "" : selected ? "Selected · " : "All filtered · ";
  return <>
    {menu ? <DropdownMenu>
      <DropdownMenuTrigger asChild><Button variant="outline" size="sm" disabled={disabled || !count || busy}><Download className="mr-1 h-4 w-4" />Download</Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => configure("pdf")}><FileDown className="mr-2 h-4 w-4" />Download PDF</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => configure("docx")}><FileText className="mr-2 h-4 w-4" />Download Word</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu> : <>
      <Button variant="outline" size="sm" disabled={disabled || !count || busy} onClick={() => configure("docx")}><FileText className="mr-1 h-4 w-4" />{label}Word ({count})</Button>
      <Button variant="outline" size="sm" disabled={disabled || !count || busy} onClick={() => configure("pdf")}><FileDown className="mr-1 h-4 w-4" />{label}PDF ({count})</Button>
    </>}
    <Dialog open={open} onOpenChange={value => { setOpen(value); if (!value) { generation.current++; setBusy(false); setReady(null); } }}>
      <DialogContent className="max-w-md"><DialogTitle>Workout download</DialogTitle><DialogDescription aria-live="polite">{status || `${count} ${count === 1 ? "workout" : "workouts"} · ${format === "docx" ? "Word" : "PDF"}`}</DialogDescription>
        {!busy && !ready && <><label className="flex items-center justify-between gap-4"><span>Include pictures</span><Switch checked={includePictures} onCheckedChange={setIncludePictures} aria-label="Include pictures" /></label><Button onClick={() => void prepare(format)}><FileDown className="mr-2 h-4 w-4" />Prepare {format === "docx" ? "Word" : "PDF"}</Button></>}
        {busy && <Loader2 className="h-6 w-6 animate-spin text-primary" />}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {busy && <Button variant="outline" onClick={() => { generation.current++; setBusy(false); setOpen(false); }}>Cancel</Button>}
        {ready && <Button onClick={() => { void deliverExerciseFile(ready.blob, ready.name).then(() => { setOpen(false); setReady(null); generation.current++; }).catch(() => setError("The file could not be saved. Please try again.")); }}><Download className="mr-2 h-4 w-4" />Download {ready.name.endsWith(".pdf") ? "PDF" : "Word"}</Button>}
      </DialogContent>
    </Dialog>
  </>;
}