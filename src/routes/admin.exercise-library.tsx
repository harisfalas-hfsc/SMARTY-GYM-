import { createFileRoute } from "@tanstack/react-router";
import { TitleKeyword } from "@/components/TitleKeyword";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { ExerciseDownloads } from "@/components/admin/ExerciseDownloads";
import { Database, Loader2, ShieldAlert, UploadCloud, FileJson, Images } from "lucide-react";
import { adminCheckAccess } from "@/lib/admin.functions";
import {
  getExerciseLibraryStatus,
  importExerciseLibrary,
  type ExerciseLibraryStatus,
} from "@/lib/exercise-library.functions";

const BUCKET = "exercise-library";
const CONCURRENCY = 6;

export const Route = createFileRoute("/admin/exercise-library")({
  component: Page,
  head: () => ({
    meta: [
      { title: "Exercise Library Upload | SmartyGym Admin" },
      {
        name: "description",
        content:
          "Admin tool to bulk upload the SmartyGym exercise library: animated GIF demonstrations and the exercise metadata JSON file.",
      },
      { property: "og:title", content: "Exercise Library Upload | SmartyGym Admin" },
      {
        property: "og:description",
        content: "Bulk upload exercise GIFs and metadata JSON for SmartyGym.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

function Page() {
  const [authed, setAuthed] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    void adminCheckAccess()
      .then((r) => {
        if (active) setAuthed(Boolean(r?.isAdmin));
      })
      .catch(() => {
        if (active) setAuthed(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex min-h-[100dvh] w-full flex-col bg-background text-foreground">
      <main className="mx-auto w-full max-w-[1100px] px-4 pb-16 pt-4 lg:max-w-6xl lg:px-8">
        {authed === null ? (
          <div className="mt-10 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : !authed ? (
          <div className="mx-auto mt-10 max-w-sm rounded-3xl border border-coach-line bg-card p-6 text-center shadow-sm">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-xl font-extrabold">Admin access only</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              This area is restricted to SmartyGym administrators.
            </p>
          </div>
        ) : (
          <Uploader />
        )}
      </main>
    </div>
  );
}





type Status = {
  total: number;
  done: number;
  failed: { name: string; error: string }[];
  running: boolean;
};

function Uploader() {
  const gifsRef = useRef<HTMLInputElement>(null);
  const folderRef = useRef<HTMLInputElement>(null);
  const jsonRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<Status>({ total: 0, done: 0, failed: [], running: false });
  const [log, setLog] = useState<string | null>(null);
  const [existing, setExisting] = useState<number | null>(null);
  const [libStatus, setLibStatus] = useState<ExerciseLibraryStatus | null>(null);
  const [importing, setImporting] = useState(false);
  const [importLog, setImportLog] = useState<string | null>(null);

  async function refreshLibraryStatus() {
    try {
      const s = await getExerciseLibraryStatus();
      setLibStatus(s);
    } catch {
      setLibStatus(null);
    }
  }

  async function runImport() {
    setImporting(true);
    setImportLog(null);
    try {
      const res = await importExerciseLibrary();
      setImportLog(
        res.ok
          ? `Imported ${res.imported} exercises into the database${res.skipped ? ` (${res.skipped} records skipped)` : ""}.`
          : `Imported ${res.imported} exercises with problems: ${res.errors.join(" | ")}`,
      );
    } catch (e) {
      setImportLog(e instanceof Error ? e.message : "Import failed.");
    } finally {
      setImporting(false);
      void refreshLibraryStatus();
    }
  }

  async function refreshCount() {
    let count = 0;
    let offset = 0;
    for (let i = 0; i < 50; i++) {
      const { data, error } = await supabase.storage
        .from(BUCKET)
        .list("gifs", { limit: 100, offset });
      if (error || !data) break;
      count += data.length;
      if (data.length < 100) break;
      offset += 100;
    }
    setExisting(count);
  }
  useEffect(() => {
    void refreshCount();
    void refreshLibraryStatus();
  }, []);

  async function uploadMany(files: File[], prefix: string) {
    if (!files.length) return;
    setStatus({ total: files.length, done: 0, failed: [], running: true });
    setLog(null);
    let index = 0;
    const failed: { name: string; error: string }[] = [];
    let done = 0;

    async function worker() {
      while (index < files.length) {
        const i = index++;
        const file = files[i];
        if (!file) continue;
        const rel =
          ((file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name)
            .split("/")
            .pop() || file.name;
        const { error } = await supabase.storage
          .from(BUCKET)
          .upload(`${prefix}/${rel}`, file, {
            upsert: true,
            contentType: file.type || undefined,
            cacheControl: "31536000",
          });
        if (error) failed.push({ name: rel, error: error.message });
        done++;
        if (done % 5 === 0 || done === files.length) {
          setStatus((s) => ({ ...s, done, failed: [...failed] }));
        }
      }
    }

    await Promise.all(Array.from({ length: CONCURRENCY }, worker));
    setStatus({ total: files.length, done: files.length, failed, running: false });
    setLog(
      `Uploaded ${files.length - failed.length} of ${files.length} files${failed.length ? ` — ${failed.length} failed` : ""}.`,
    );
    void refreshCount();
  }

  function pickGifs(list: FileList | null) {
    const files = Array.from(list ?? []).filter(
      (f) => f.type === "image/gif" || /\.(gif|webp|mp4|png|jpe?g)$/i.test(f.name),
    );
    void uploadMany(files, "gifs");
  }

  function pickJson(list: FileList | null) {
    const files = Array.from(list ?? []).filter((f) => /\.json$/i.test(f.name));
    void uploadMany(files, "data");
  }

  const pct = status.total ? Math.round((status.done / status.total) * 100) : 0;

  return (
    <div className="space-y-6 py-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight"><TitleKeyword text="Exercise library upload" /></h1>
        <p className="text-sm text-muted-foreground">
          Upload the exercise GIFs and the metadata JSON here.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <Images className="h-4 w-4 text-primary" /> Exercise GIFs
            </CardTitle>
            {existing !== null && <Badge variant="secondary">{existing} stored</Badge>}
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Pick the whole folder (recommended for 1,300+ files) or select the files manually.
              Uploads run {CONCURRENCY} at a time and existing files are overwritten.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => folderRef.current?.click()}
                disabled={status.running}
              >
                <UploadCloud className="mr-2 h-4 w-4" />
                Choose folder
              </Button>
              <Button
                variant="outline"
                onClick={() => gifsRef.current?.click()}
                disabled={status.running}
              >
                Choose files
              </Button>
            </div>
            <input
              ref={folderRef}
              type="file"
              multiple
              // @ts-expect-error non-standard directory attributes
              webkitdirectory=""
              directory=""
              className="hidden"
              onChange={(e) => pickGifs(e.target.files)}
            />
            <input
              ref={gifsRef}
              type="file"
              multiple
              accept="image/gif,image/webp,image/png,image/jpeg,video/mp4"
              className="hidden"
              onChange={(e) => pickGifs(e.target.files)}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileJson className="h-4 w-4 text-primary" /> Metadata JSON
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Upload the exercise JSON file. It is stored at <code>data/</code> inside the library
              and can be read later by the plan generator.
            </p>
            <Button
              variant="outline"
              onClick={() => jsonRef.current?.click()}
              disabled={status.running}
            >
              <UploadCloud className="mr-2 h-4 w-4" />
              Choose JSON file
            </Button>
            <input
              ref={jsonRef}
              type="file"
              multiple
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => pickJson(e.target.files)}
            />
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <Database className="h-4 w-4 text-primary" /> Import into the exercise database
            </CardTitle>
            {libStatus !== null && (
              <Badge variant="secondary">{libStatus.exercisesInDb} in database</Badge>
            )}
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              After the metadata JSON is uploaded, run the import once. It reads every JSON file
              stored under <code>data/</code> and fills the exercise table that the coach, the
              public library and the workout engine actually use. Safe to run again — existing
              exercises are updated, not duplicated.
            </p>
            {libStatus !== null && (
              <p className="text-xs text-muted-foreground">
                Stored: {libStatus.gifsInStorage} media files ·{" "}
                {libStatus.jsonFiles.length
                  ? `metadata: ${libStatus.jsonFiles.join(", ")}`
                  : "no metadata JSON yet"}
              </p>
            )}
            <Button
              onClick={() => void runImport()}
              disabled={status.running || importing || !libStatus?.jsonFiles.length}
            >
              {importing ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Database className="mr-2 h-4 w-4" />
              )}
              {importing ? "Importing…" : "Import exercises into the database"}
            </Button>
            {importLog && <p className="text-sm text-muted-foreground">{importLog}</p>}
          </CardContent>
        </Card>
        <ExerciseDownloads />
      </div>

      {(status.running || status.total > 0) && (
        <Card>
          <CardContent className="space-y-3 pt-6">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold">
                {status.running ? "Uploading…" : "Upload finished"}
              </span>
              <span className="text-muted-foreground">
                {status.done} / {status.total} ({pct}%)
              </span>
            </div>
            <Progress value={pct} />
            {log && <p className="text-sm text-muted-foreground">{log}</p>}
            {status.failed.length > 0 && (
              <div className="max-h-48 overflow-auto rounded-xl border bg-muted/40 p-3 text-xs">
                {status.failed.map((f) => (
                  <div key={f.name} className="text-destructive">
                    {f.name}: {f.error}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
