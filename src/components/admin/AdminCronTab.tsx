import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MinusCircle,
  Play,
  Save,
  Search,
  XCircle,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  adminGetCronJobs,
  adminClearResolvedErrors,
  adminListErrors,
  adminResolveAllErrors,
  adminResolveError,
  adminRunCronJob,
  adminSaveCronJob,
  type ErrorEventRow,
} from "@/lib/cron.functions";
import type { CronChannel, CronJobDefinition } from "@/lib/cron/registry";
import { greetingParagraphs, isGreetingKey } from "@/lib/greetings/holiday-greetings";

const CHANNEL_LABEL: Record<CronChannel, string> = {
  "member-email": "Member email",
  "admin-email": "Admin email",
  "in-app": "In-app notification",
  system: "System only",
};
const FILTERS: { key: "all" | CronChannel | "instant"; label: string }[] = [
  { key: "all", label: "All jobs" },
  { key: "member-email", label: "Member emails" },
  { key: "admin-email", label: "Admin emails" },
  { key: "in-app", label: "In-app notifications" },
  { key: "instant", label: "Instant (on event)" },
  { key: "system", label: "System only" },
];
import type { CronJobConfig, CronRunRow } from "@/lib/cron/jobs.server";
import { HEALTH_CHECKS, DEFAULT_HEALTH_RECIPIENT } from "@/lib/cron/health-checks";
import { AppConfirmDialog } from "@/components/ui/app-dialog";
import { DEFAULT_GIFT_INTRO } from "@/lib/gifts/rules";
import giftImage from "@/assets/smarty-gift.jpg";

const pad = (n: number) => String(n).padStart(2, "0");

function formatDateTime(iso: string | null | undefined) {
  if (!iso) return "never";
  const d = new Date(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function AdminCronTab() {
  const getJobs = useServerFn(adminGetCronJobs);
  const saveJob = useServerFn(adminSaveCronJob);
  const runJob = useServerFn(adminRunCronJob);
  const listErrors = useServerFn(adminListErrors);
  const resolveError = useServerFn(adminResolveError);
  const resolveAllErrors = useServerFn(adminResolveAllErrors);
  const clearResolvedErrors = useServerFn(adminClearResolvedErrors);
  const [clearOpen, setClearOpen] = useState(false);
  const [problemsBusy, setProblemsBusy] = useState(false);
  const [filter, setFilter] = useState<"all" | CronChannel | "instant">("all");
  const [expandedRuns, setExpandedRuns] = useState<Record<string, boolean>>({});
  const [problemsOpen, setProblemsOpen] = useState(false);
  const [openJobs, setOpenJobs] = useState<Record<string, boolean>>({});

  const [definitions, setDefinitions] = useState<CronJobDefinition[] | null>(null);
  const [configs, setConfigs] = useState<Record<string, CronJobConfig>>({});
  const [runs, setRuns] = useState<CronRunRow[]>([]);
  const [index, setIndex] = useState<{
    total: number;
    generated_at: string | null;
    exercises: number;
    workouts: number;
  } | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [problems, setProblems] = useState<ErrorEventRow[]>([]);
  const [briefOpen, setBriefOpen] = useState(false);
  const [briefTitle, setBriefTitle] = useState("");
  const [briefTopic, setBriefTopic] = useState("");

  async function load() {
    const r = await getJobs({ data: {} } as never);
    if ("error" in r) {
      setMessage(r.error);
      setDefinitions([]);
      return;
    }
    setDefinitions(r.definitions);
    setConfigs(r.configs);
    setRuns(r.runs);
    setIndex(r.index);
    const next: Record<string, string> = {};
    for (const def of r.definitions) {
      const c = r.configs[def.key];
      const lines = def.key === "seo-refresh" ? c?.content?.keywords : c?.content?.lines;
      next[def.key] = def.key === "smarty-gift-reminders"
        ? (lines?.join("\n") || DEFAULT_GIFT_INTRO)
        : isGreetingKey(def.key)
          ? greetingParagraphs(def.key, lines).join("\n")
          : (lines ?? []).join("\n");
    }
    setDrafts(next);
  }

  useEffect(() => {
    void load();
    void loadProblems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function patch(
    key: string,
    patchData: { enabled?: boolean; hour?: number; minute?: number; content?: object },
  ) {
    setBusy(key);
    setMessage(null);
    const r = await saveJob({ data: { key, ...patchData } as never });
    setBusy(null);
    if ("error" in r) setMessage(r.error);
    else {
      setConfigs((prev) => ({ ...prev, [key]: r.config }));
      setMessage("Saved.");
    }
  }

  async function loadProblems() {
    const r = await listErrors({ data: {} } as never);
    if (!("error" in r)) setProblems(r.errors);
  }

  async function resolveProblem(id: string) {
    await resolveError({ data: { id } });
    void loadProblems();
  }

  function setContent(key: string, patchContent: Record<string, unknown>) {
    setConfigs((prev) => {
      const current = prev[key] as CronJobConfig | undefined;
      if (!current) return prev;
      return {
        ...prev,
        [key]: { ...current, content: { ...current.content, ...patchContent } },
      };
    });
  }

  async function saveContent(def: CronJobDefinition) {
    const lines = (drafts[def.key] ?? "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    await patch(def.key, {
      content: { ...configs[def.key]?.content, ...(def.key === "seo-refresh" ? { keywords: lines } : { lines }) },
    });
  }

  async function writeArticleNow() {
    const key = "generate-weekly-blog-article";
    setBusy(key);
    setMessage(null);
    const r = await runJob({
      data: {
        key,
        force: true,
        brief: { titleKeywords: briefTitle.trim(), topicKeywords: briefTopic.trim() },
      },
    });
    setBusy(null);
    if ("error" in r) setMessage(r.error);
    else {
      setMessage(r.summary);
      setBriefOpen(false);
      setBriefTitle("");
      setBriefTopic("");
      void load();
    }
  }

  async function runNow(key: string, force: boolean) {
    setBusy(key);
    setMessage(null);
    const r = await runJob({ data: { key, force } });
    setBusy(null);
    if ("error" in r) setMessage(r.error);
    else {
      setMessage(`${r.summary}${r.emailed ? " Report emailed." : ""}`);
      void load();
    }
  }

  if (!definitions) {
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const briefBusy = busy === "generate-weekly-blog-article";

  return (
    <div className="space-y-4">
      <Dialog open={briefOpen} onOpenChange={(o) => (briefBusy ? null : setBriefOpen(o))}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Write a blog article now</DialogTitle>
            <DialogDescription>
              Give the keywords. The article is written, illustrated with a cover image, published
              on /blog, sent to every member's inbox and reported to you by email — exactly like the
              weekly one.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="brief-title">Title keywords</Label>
              <Input
                id="brief-title"
                value={briefTitle}
                onChange={(e) => setBriefTitle(e.target.value)}
                placeholder="e.g. rehab after surgery"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="brief-topic">Subject keywords</Label>
              <Textarea
                id="brief-topic"
                rows={4}
                value={briefTopic}
                onChange={(e) => setBriefTopic(e.target.value)}
                placeholder="e.g. ACL injury, surgery, ligament replacement, return-to-training phases"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              disabled={briefBusy || (!briefTitle.trim() && !briefTopic.trim())}
              onClick={() => void writeArticleNow()}
            >
              {briefBusy ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Play className="mr-2 h-4 w-4" />
              )}
              {briefBusy ? "Writing…" : "Write and publish"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="rounded-2xl border border-coach-line bg-card p-4">
        <div className="flex items-center gap-2 text-sm font-bold">
          <CalendarClock className="h-4 w-4 text-primary" /> How the scheduler works
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          One scheduler runs every 5 minutes. Each job below decides whether it is due.
          Every scheduled job has its own time below (Cyprus time, or each member's own local
          time where noted). In-app notifications go out when their job runs. Blog article
          creation and the blog member email have separate times. Instant jobs send the moment
          the event happens (publish, share, payment, problem).
        </p>
        {index ? (
          <p className="mt-2 text-sm">
            <span className="font-semibold">{index.total}</span> keywords indexed ·{" "}
            {index.exercises} exercises · {index.workouts} workouts · last built{" "}
            {formatDateTime(index.generated_at)}
          </p>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            The keyword index has not been built yet — run the SEO update once.
          </p>
        )}
      </div>

      {message ? (
        <div className="rounded-2xl border border-coach-line bg-card p-3 text-sm">{message}</div>
      ) : null}

      <div className="space-y-3 rounded-2xl border border-coach-line bg-card p-3">
        <button
          type="button"
          aria-expanded={problemsOpen}
          onClick={() => setProblemsOpen((o) => !o)}
          className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-left text-sm font-bold"
        >
          <span className="flex min-w-0 items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-primary" />
            <span className="truncate">Latest problems</span>
          </span>
          <span className="flex shrink-0 items-center gap-2">
            {(() => {
              const open = problems.filter((p) => !p.resolved_at).length;
              return (
                <span
                  className={
                    open
                      ? "rounded-full bg-destructive px-2 py-0.5 text-xs font-semibold text-destructive-foreground"
                      : "rounded-full border border-border bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground"
                  }
                >
                  {open ? `${open} unhandled` : "All clear"}
                </span>
              );
            })()}
            <ChevronDown className={`h-4 w-4 transition-transform ${problemsOpen ? "rotate-180" : ""}`} />
          </span>
        </button>
        {problemsOpen ? (<>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={problemsBusy}
            onClick={async () => {
              setProblemsBusy(true);
              await loadProblems();
              setProblemsBusy(false);
            }}
          >
            Refresh
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={problemsBusy || !problems.some((p) => !p.resolved_at)}
            onClick={async () => {
              setProblemsBusy(true);
              await resolveAllErrors({ data: {} } as never);
              await loadProblems();
              setProblemsBusy(false);
            }}
          >
            Mark all handled
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={problemsBusy || !problems.some((p) => p.resolved_at)}
            onClick={() => setClearOpen(true)}
          >
            Clear handled problems
          </Button>
        </div>
        <AppConfirmDialog
          open={clearOpen}
          onOpenChange={setClearOpen}
          title="Clear handled problems?"
          description="Every problem marked as handled will be removed from this list. Unhandled problems stay."
          confirmLabel="Clear"
          tone="danger"
          busy={problemsBusy}
          onConfirm={async () => {
            setProblemsBusy(true);
            await clearResolvedErrors({ data: {} } as never);
            await loadProblems();
            setProblemsBusy(false);
            setClearOpen(false);
          }}
        />
        {problems.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No problems recorded. Every problem here was also emailed to you.
          </p>
        ) : (
          <ul className="max-h-80 space-y-2 overflow-y-auto pr-2 text-sm">
            {problems.map((p) => (
              <li
                key={p.id}
                className="flex items-start justify-between gap-3 border-l-2 border-primary pl-3"
              >
                <div>
                  <p className="font-semibold">
                    {p.source ?? p.kind} — {p.message}
                  </p>
                  <p className="text-muted-foreground">
                    {formatDateTime(p.created_at)}
                    {p.occurrences > 1 ? ` · ${p.occurrences}×` : ""}
                    {p.user_email ? ` · ${p.user_email}` : ""}
                    {p.route ? ` · ${p.route}` : ""}
                    {p.resolved_at ? " · handled" : ""}
                  </p>
                </div>
                {p.resolved_at ? null : (
                  <Button size="sm" variant="ghost" onClick={() => void resolveProblem(p.id)}>
                    Mark handled
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
        </>) : null}
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter jobs">
        {FILTERS.map((f) => (
          <Button
            key={f.key}
            size="sm"
            variant={filter === f.key ? "default" : "outline"}
            onClick={() => setFilter(f.key)}
          >
            {f.label} (
            {f.key === "all"
              ? definitions.length
              : definitions.filter((d) => (f.key === "instant" ? d.instant : d.channels.includes(f.key as CronChannel))).length}
            )
          </Button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setOpenJobs(Object.fromEntries(definitions.map((d) => [d.key, true])))}
        >
          Expand all
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setOpenJobs({})}>
          Collapse all
        </Button>
      </div>

      {definitions
        .filter((d) => filter === "all" || (filter === "instant" ? d.instant : d.channels.includes(filter)))
        .map((def) => {
        const config = configs[def.key];
        const enabled = config?.enabled ?? def.defaults.enabled;
        const hour = config?.hour ?? def.defaults.hour;
        const minute = config?.minute ?? def.defaults.minute;
        const allJobRuns = runs.filter((r) => r.job_key === def.key);
        const jobRuns = allJobRuns.slice(0, expandedRuns[def.key] ? 30 : 10);
        const jobOpen = !!openJobs[def.key];
        const lastRun = allJobRuns[0];
        const when = def.instant
          ? "Instant"
          : def.timeEditable
            ? def.hourOnly
              ? `${pad(hour)}:00`
              : `${pad(hour)}:${pad(minute)}`
            : "Automatic";

        return (
          <div key={def.key} className={`rounded-2xl border border-coach-line bg-card ${jobOpen ? "space-y-4 p-4" : "px-3 py-2"}`}>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <button
                type="button"
                aria-expanded={jobOpen}
                onClick={() => setOpenJobs((prev) => ({ ...prev, [def.key]: !prev[def.key] }))}
                className="min-w-0 text-left"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${jobOpen ? "rotate-180" : ""}`} />
                  <span className="truncate text-sm font-extrabold sm:text-base">{def.label}</span>
                  {lastRun && lastRun.status === "failed" ? (
                    <XCircle className="h-4 w-4 shrink-0 text-red-500" aria-label="Last run failed" />
                  ) : null}
                </span>
                <span className="mt-0.5 block truncate pl-6 text-xs text-muted-foreground">
                  {when}
                  {lastRun ? ` · last ${formatDateTime(lastRun.ran_at)}` : ""}
                </span>
              </button>
              <div className="flex shrink-0 items-center gap-2 rounded-xl border border-coach-line px-2 py-1">
                <span className="text-xs font-extrabold uppercase tracking-wider">
                  {enabled ? "ON" : "OFF"}
                </span>
                <Switch
                  checked={enabled}
                  disabled={busy === def.key}
                  onCheckedChange={(v) => void patch(def.key, { enabled: v })}
                  aria-label={`${def.label} on or off`}
                  className="h-8 w-14 data-[state=unchecked]:bg-muted [&>span]:h-6 [&>span]:w-6 [&>span]:bg-primary [&>span]:data-[state=checked]:translate-x-6"
                />
              </div>
            </div>
            {jobOpen ? (<>
            <div>
              <div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {def.instant ? (
                    <span className="rounded-full border border-primary px-2 py-0.5 text-xs font-semibold text-primary">
                      Instant (on event)
                    </span>
                  ) : null}
                  {def.channels.map((c) => (
                    <span key={c} className="rounded-full border border-border bg-muted px-2 py-0.5 text-xs font-semibold">
                      {CHANNEL_LABEL[c]}
                    </span>
                  ))}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{def.description}</p>
              </div>
            </div>

            <div className="rounded-xl border border-border/60 bg-muted/30 p-3 text-sm">
              <div className="flex items-center gap-2 font-semibold">
                <Clock className="h-4 w-4 text-primary" /> When it runs
              </div>
              <p className="mt-1 text-muted-foreground">{def.timingNote}</p>
              {def.timeEditable ? (
                <div className="mt-3 flex flex-wrap items-end gap-3">
                  <div>
                    <Label htmlFor={`${def.key}-h`}>{def.settings?.includes("nightHour") ? "Morning hour" : "Hour"}</Label>
                    <Input
                      id={`${def.key}-h`}
                      type="number"
                      min={0}
                      max={23}
                      value={hour}
                      className="w-24"
                      onChange={(e) =>
                        setConfigs((prev) => ({
                          ...prev,
                          [def.key]: {
                            ...(prev[def.key] as CronJobConfig),
                            hour: Number(e.target.value),
                          },
                        }))
                      }
                    />
                  </div>
{def.hourOnly ? null : (
                  <div>
                    <Label htmlFor={`${def.key}-m`}>Minute</Label>
                    <Input
                      id={`${def.key}-m`}
                      type="number"
                      min={0}
                      max={59}
                      value={minute}
                      className="w-24"
                      onChange={(e) =>
                        setConfigs((prev) => ({
                          ...prev,
                          [def.key]: {
                            ...(prev[def.key] as CronJobConfig),
                            minute: Number(e.target.value),
                          },
                        }))
                      }
                    />
                  </div>
                  )}
                  {def.settings?.includes("nightHour") ? (
                    <div>
                      <Label htmlFor={`${def.key}-nh`}>Night hour</Label>
                      <Input
                        id={`${def.key}-nh`}
                        type="number"
                        min={19}
                        max={21}
                        value={config?.content?.nightHour ?? 20}
                        className="w-24"
                        onChange={(e) => setContent(def.key, { nightHour: Number(e.target.value) })}
                      />
                    </div>
                  ) : null}
                  <Button
                    size="sm"
                    disabled={busy === def.key}
                    onClick={() =>
                      void patch(def.key, {
                        hour,
                        minute: def.hourOnly ? 0 : minute,
                        ...(def.settings?.includes("nightHour") ? { content: config?.content ?? {} } : {}),
                      })
                    }
                  >
                    <Save className="mr-2 h-4 w-4" /> Save time
                  </Button>
                </div>
              ) : null}
            </div>

            <Collapsible>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" className="w-full justify-between px-2">
                  Message and settings
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="mt-2 space-y-3">
                <div className="rounded-xl border border-border/60 bg-muted/30 p-3 text-sm">
                  <div className="flex items-center gap-2 font-semibold">
                    <Mail className="h-4 w-4 text-primary" /> Exactly what is sent
                  </div>
                  <ul className="mt-2 space-y-2">
                    {def.sends.map((s, i) => (
                      <li key={i} className="border-l-2 border-primary pl-3">
                        <p className="font-semibold">{s.title}</p>
                        <p className="text-muted-foreground">{s.body}</p>
                      </li>
                    ))}
                  </ul>
                </div>

                {def.settings?.length ? (
                  <div className="space-y-3 rounded-xl border border-border/60 bg-muted/30 p-3 text-sm">
                    <div className="font-semibold">Settings</div>

                    {def.settings.includes("recipient") ? (
                      <div className="space-y-1">
                        <Label htmlFor={`${def.key}-to`}>Send to</Label>
                        <Input
                          id={`${def.key}-to`}
                          type="email"
                          value={config?.content?.recipient ?? ""}
                          placeholder={DEFAULT_HEALTH_RECIPIENT}
                          onChange={(e) => setContent(def.key, { recipient: e.target.value })}
                        />
                      </div>
                    ) : null}

                    {def.settings.includes("severity") ? (
                      <div className="space-y-1">
                        <Label htmlFor={`${def.key}-sev`}>Email me about</Label>
                        <select
                          id={`${def.key}-sev`}
                          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                          value={config?.content?.minSeverity ?? "error"}
                          onChange={(e) => setContent(def.key, { minSeverity: e.target.value })}
                        >
                          <option value="error">Real failures only (recommended)</option>
                          <option value="all">Everything, including warnings</option>
                        </select>
                      </div>
                    ) : null}

                    {def.settings.includes("groupWindow") ? (
                      <div className="space-y-1">
                        <Label htmlFor={`${def.key}-gw`}>
                          Group repeats of the same problem for (minutes)
                        </Label>
                        <Input
                          id={`${def.key}-gw`}
                          type="number"
                          min={1}
                          max={1440}
                          className="w-28"
                          value={config?.content?.groupWindowMin ?? 60}
                          onChange={(e) =>
                            setContent(def.key, { groupWindowMin: Number(e.target.value) })
                          }
                        />
                      </div>
                    ) : null}

                    {def.settings.includes("checks") ? (
                      <div className="space-y-2">
                        <Label>Checks included in the report</Label>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {HEALTH_CHECKS.map((c) => {
                            const selected = config?.content?.checks;
                            const on = !selected?.length || selected.includes(c.key);
                            return (
                              <label key={c.key} className="flex items-center gap-2 text-sm">
                                <Switch
                                  checked={on}
                                  onCheckedChange={(v) => {
                                    const base = selected?.length
                                      ? selected
                                      : HEALTH_CHECKS.map((x) => x.key);
                                    const next = v
                                      ? Array.from(new Set([...base, c.key]))
                                      : base.filter((k) => k !== c.key);
                                    setContent(def.key, { checks: next });
                                  }}
                                  aria-label={c.label}
                                />
                                <span>{c.label}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}

                    <Button
                      size="sm"
                      disabled={busy === def.key}
                      onClick={() => void patch(def.key, { content: config?.content ?? {} })}
                    >
                      <Save className="mr-2 h-4 w-4" /> Save settings
                    </Button>
                  </div>
                ) : null}

                {def.contentEditable ? (
                  <div className="space-y-2">
                    <Label htmlFor={`${def.key}-c`}>{def.contentLabel}</Label>
                    <Textarea
                      id={`${def.key}-c`}
                      rows={5}
                      value={drafts[def.key] ?? ""}
                      onChange={(e) => setDrafts((p) => ({ ...p, [def.key]: e.target.value }))}
                    />
                    <p className="text-xs text-muted-foreground">{def.contentHelp}</p>
                    {def.key === "smarty-gift-reminders" && <div className="max-w-md overflow-hidden rounded-lg border border-border bg-card">
                      <img src={giftImage} width={1536} height={1024} alt="Smarty Gift email preview" loading="lazy" className="aspect-[2/1] w-full object-cover" />
                      <div className="space-y-3 p-4"><p className="font-bold text-primary">Smarty Gift</p><p className="whitespace-pre-line text-sm">{drafts[def.key] || DEFAULT_GIFT_INTRO}</p><p className="text-sm">[Recipient’s chosen greeting]<br />From [sender’s name]</p><Button disabled size="sm">Claim Your 1-Month Premium Gift</Button></div>
                    </div>}
                    <Button
                      size="sm"
                      disabled={busy === def.key}
                      onClick={() => void saveContent(def)}
                    >
                      <Save className="mr-2 h-4 w-4" /> Save content
                    </Button>
                  </div>
                ) : null}
              </CollapsibleContent>
            </Collapsible>

            {def.key === "health-check" ? (
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy === def.key}
                  onClick={() => void runNow(def.key, false)}
                >
                  {busy === def.key ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Play className="mr-2 h-4 w-4" />
                  )}
                  Run the check now and email me
                </Button>
              </div>
            ) : null}

            {def.key === "smarty-gift-reminders" && <Button size="sm" variant="outline" disabled={busy === def.key} onClick={() => void runNow(def.key, false)}>
              <Play className="mr-2 h-4 w-4" />Run due gift reminders now
            </Button>}

            {def.key === "smarty-gift-expiry" && <Button size="sm" variant="outline" disabled={busy === def.key || !enabled} onClick={() => void runNow(def.key, false)}>
              <Play className="mr-2 h-4 w-4" />Run due gift ending notices now
            </Button>}

            {def.key === "generate-weekly-blog-article" ? (
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy === def.key}
                  onClick={() => setBriefOpen(true)}
                >
                  {busy === def.key ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Play className="mr-2 h-4 w-4" />
                  )}
                  Write an article now
                </Button>
              </div>
            ) : null}

            {def.key === "seo-refresh" ? (
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy === def.key}
                  onClick={() => void runNow(def.key, false)}
                >
                  {busy === def.key ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Play className="mr-2 h-4 w-4" />
                  )}
                  Run now
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busy === def.key}
                  onClick={() => void runNow(def.key, true)}
                >
                  <Search className="mr-2 h-4 w-4" /> Force full rebuild
                </Button>
              </div>
            ) : null}

            <div className="text-sm">
              <p className="font-semibold">Latest activity</p>
              {jobRuns.length === 0 ? (
                <p className="text-muted-foreground">
                  No activity has been logged for this job yet. Existing workouts do not count as
                  scheduler history.
                </p>
              ) : (
                <ul className="mt-2 max-h-40 space-y-2 overflow-y-auto pr-2">
                  {jobRuns.map((r) => (
                    <li key={r.id} className="flex items-start gap-2 text-muted-foreground">
                      {r.status === "ok" ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                      ) : r.status === "skipped" ? (
                        <MinusCircle className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
                      ) : (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                      )}
                      <span>
                        {formatDateTime(r.ran_at)} — {r.summary}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {allJobRuns.length > 10 ? (
                <Button
                  size="sm"
                  variant="ghost"
                  className="mt-1"
                  onClick={() =>
                    setExpandedRuns((prev) => ({ ...prev, [def.key]: !prev[def.key] }))
                  }
                >
                  {expandedRuns[def.key] ? "Show less" : "Show more"}
                </Button>
              ) : null}
            </div>
            </>) : null}
          </div>
        );
      })}
    </div>
  );
}
