import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Brain, CalendarDays, Gauge, ListChecks, CircleSlash, ClipboardCheck, ChevronDown, HeartPulse } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { getMyInsights } from "@/lib/weekly-insights.functions";
import { readinessPresentation } from "@/lib/performance/readiness";
import { readinessTone } from "@/lib/performance/readiness-tone";
import { getLiveReadiness } from "@/lib/performance.functions";
import { getCoachSnapshot } from "@/lib/coach.functions";
import type { CoachSnapshot } from "@/lib/coach-snapshot";
import { titleCase, type WeeklyInsights } from "@/lib/insights/compute";
import { MetricLineChart } from "@/components/performance/MetricLineChart";
import { reportChartGeometry } from "@/lib/report-chart";

import { LOAD_TEXT } from "@/lib/insights/presentation";
import { cn } from "@/lib/utils";
import { useCheckinRevision } from "@/hooks/useCheckinRevision";

const fmt = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

function Delta({ now, prev }: { now: number; prev: number }) {
  if (now === prev) return <span className="text-xs text-muted-foreground">= last week</span>;
  const up = now > prev;
  return (
    <span className={cn("text-xs font-bold", up ? "text-emerald-500" : "text-amber-500")}>
      {up ? "↑" : "↓"} {Math.abs(now - prev)} vs last week
    </span>
  );
}

function Card({ title, icon: Icon, children, tone = "text-primary" }: { title: string; icon: typeof Brain; children: React.ReactNode; tone?: string }) {
  return (
    <section className="app-card p-4 sm:p-5">
      <h3 className="mb-3 flex items-center gap-2 text-base font-black">
        <Icon className={cn("h-5 w-5", tone)} /> {title}
      </h3>
      {children}
    </section>
  );
}

/** Today's pick — the exact same decision as the Smarty Coach pop-up. */
function CoachTodayTip() {
  const revision = useCheckinRevision();
  const fetchSnapshot = useServerFn(getCoachSnapshot);
  const [snap, setSnap] = useState<CoachSnapshot | null>(null);
  useEffect(() => {
    let active = true;
    fetchSnapshot().then((s) => { if (active) setSnap(s as CoachSnapshot); }).catch(() => undefined);
    return () => { active = false; };
  }, [fetchSnapshot, revision]);
  if (!snap || snap.access !== "ready") return null;
  const name = snap.todayFocus.workoutName;
  const params = "params" in snap.action ? (snap.action.params as { workoutId?: string } | undefined) : undefined;
  const href = params?.workoutId ? `/smarty-workouts/${params.workoutId}` : snap.action.to;
  return (
    <div className="rounded-xl border border-coach-line p-3 md:col-span-2">
      <p className="font-bold">🎯 Today: {name ?? snap.headline}</p>
      {snap.todayFocus.category ? <p className="text-xs text-muted-foreground">{titleCase(snap.todayFocus.category)}{snap.todayFocus.duration ? ` · ${snap.todayFocus.duration} min` : ""}</p> : null}
      <p className="mt-1 text-sm text-muted-foreground">{snap.reasons[0] ?? snap.recommendation}</p>
      <a href={href} className="mt-2 inline-block text-sm font-bold text-primary">{snap.action.label} →</a>
    </div>
  );
}

type LiveReadiness = Awaited<ReturnType<typeof getLiveReadiness>>;

/** Readiness right now — refreshed while visible, never a weekly average. */
function LiveReadinessCard() {
  const revision = useCheckinRevision();
  const fetchReadiness = useServerFn(getLiveReadiness);
  const [value, setValue] = useState<LiveReadiness | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const load = () => {
      if (document.visibilityState === "hidden") return;
      fetchReadiness({ data: {} })
        .then((r) => { if (active) { setValue(r as LiveReadiness); setFailed(false); } })
        .catch(() => { if (active) setFailed(true); });
    };
    load();
    const timer = window.setInterval(load, 60_000);
    document.addEventListener("visibilitychange", load);
    window.addEventListener("focus", load);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
      window.removeEventListener("focus", load);
    };
  }, [fetchReadiness, revision]);

  const presentation = value ? readinessPresentation(value) : null;
  return (
    <Card title="Readiness right now" icon={HeartPulse} tone="text-rose-500">
      {value ? (
        <>
          <p className={`text-2xl font-black ${readinessTone(presentation?.score)}`}>{presentation ? `${presentation.score}/10` : ""} <span className="text-sm font-medium">{presentation?.label ?? ""}</span></p>
          <p className="mt-1 text-sm text-muted-foreground">{value.reason}</p>
        </>
      ) : failed ? (
        <p className="text-sm text-muted-foreground">Readiness could not load. Please try again in a moment.</p>
      ) : (
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
      )}
      <Link to="/smarty-checkins" className="mt-3 inline-block text-sm font-bold text-primary">Open Smarty Check-ins →</Link>
      <Link to="/readiness-science" className="mt-2 block text-sm font-bold text-primary">About Readiness →</Link>
    </Card>
  );
}

/** Persistent Logbook disclosure, independent of the selected view. */
export function InsightsCard() {
  const hash = useRouterState({ select: (state) => state.location.hash });
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (hash !== "insights" && hash !== "#insights") return;
    setOpen(true);
    const frame = window.requestAnimationFrame(() => document.getElementById("insights")?.scrollIntoView({ behavior: "instant", block: "start" }));
    return () => window.cancelAnimationFrame(frame);
  }, [hash]);

  useEffect(() => {
    const reveal = () => { setOpen(true); window.requestAnimationFrame(() => document.getElementById("insights")?.scrollIntoView({ behavior: "smooth", block: "start" })); };
    const openLinkedReport = () => { if (window.location.hash === "#insights") reveal(); };
    openLinkedReport();
    window.addEventListener("hashchange", openLinkedReport);
    window.addEventListener("smarty:open-insights", reveal);
    return () => { window.removeEventListener("hashchange", openLinkedReport); window.removeEventListener("smarty:open-insights", reveal); };
  }, []);

  return (
    <Collapsible id="insights" open={open} onOpenChange={setOpen} className="mt-4 scroll-mt-24">
      <div className={cn(open && "sticky top-11 z-30 -mx-1 bg-background/95 px-1 py-1.5 backdrop-blur-sm lg:top-[68px]")}>
        <CollapsibleTrigger asChild>
          <Button variant="outline" className="app-card h-auto min-h-16 w-full justify-start gap-3 whitespace-normal p-4 text-left text-foreground">
            <Brain className="h-5 w-5 shrink-0 text-primary" />
            <span className="min-w-0 flex-1">
              <span className="block text-base font-black">Insights</span>
              <span className="block text-xs font-normal text-muted-foreground">Your weekly snapshot and Smarty Coach suggestions</span>
            </span>
            <ChevronDown className={cn("h-5 w-5 shrink-0 text-primary transition-transform motion-reduce:transition-none", open && "rotate-180")} />
          </Button>
        </CollapsibleTrigger>
      </div>
      <CollapsibleContent className="pt-4">
        <InsightsSection />
      </CollapsibleContent>
    </Collapsible>
  );
}

/** The same weekly report members receive on Monday. */
export function InsightsSection({ report }: { report?: WeeklyInsights } = {}) {
  const revision = useCheckinRevision();
  const fetchInsights = useServerFn(getMyInsights);
  const [week, setWeek] = useState<"current" | "previous">("previous");
  const [data, setData] = useState<WeeklyInsights | null>(report ?? null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (report) { setData(report); return; }
    let active = true;
    setData(null);
    setError(null);
    fetchInsights({ data: { week } })
      .then((r) => active && setData(r))
      .catch((e: unknown) => active && setError(e instanceof Error ? e.message : "Insights could not be loaded."));
    return () => {
      active = false;
    };
  }, [fetchInsights, week, report, revision]);

  const k = data?.kpis;
  const dayPoints = data?.days.map((d) => ({ label: d.label, value: d.count })) ?? [];
  const loadPoints = data?.load.recent.map((r) => ({ label: fmt(r.weekStart), value: r.sessions })) ?? [];
  const dash = (v: number | null) => (v === null ? "—" : v);
  const tiles = k
    ? [
        { emoji: "🏋️", value: k.completed, label: "Workouts", extra: <Delta now={k.completed} prev={k.prevCompleted} />, tone: "border-sky-400/50 bg-sky-400/10" },
        { emoji: "📅", value: k.activeDays, label: "Active days", tone: "border-emerald-400/50 bg-emerald-400/10" },
        { emoji: "⏱️", value: `${k.plannedMinutes} min`, label: "Planned training time", extra: <Delta now={k.plannedMinutes} prev={k.prevPlannedMinutes} />, tone: "border-amber-400/50 bg-amber-400/10" },
        { emoji: "🔥", value: dash(k.currentStreak), label: `Day streak · best ${dash(k.longestStreak)}`, tone: "border-rose-400/50 bg-rose-400/10" },
        { emoji: "⭐", value: dash(k.score), label: "Progress Score", tone: "border-violet-400/50 bg-violet-400/10" },
        { emoji: "✅", value: dash(k.totalCompleted), label: "Completed in total", tone: "border-cyan-400/50 bg-cyan-400/10" },
      ]
    : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-black">Insights</h2>
          <p className="text-sm text-muted-foreground">Your weekly snapshot and suggestions from Smarty Coach.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!report && <div className="flex rounded-xl border border-border p-1">
            {(["previous", "current"] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setWeek(w)}
                className={cn("rounded-lg px-3 py-1.5 text-xs font-bold", week === w ? "bg-primary text-primary-foreground" : "text-muted-foreground")}
              >
                {w === "current" ? "This week so far" : "Last week"}
              </button>
            ))}
          </div>}
        </div>
      </div>

      {error ? (
        <p className="rounded-2xl border border-border p-4 text-sm text-muted-foreground">{error}</p>
      ) : !data ? (
        <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
      ) : (
        <div className="space-y-4">
          <section className="rounded-2xl border border-primary/40 bg-primary/5 p-4 sm:p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">Week {fmt(data.weekStart)} – {fmt(data.weekEnd)}</p>
            <p className="mt-1 text-2xl font-black">{data.headline.emoji} {data.headline.text}</p>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {tiles.map((t) => (
                <div key={t.label} className={cn("rounded-xl border p-3 text-center", t.tone)}>
                  <div className="text-xl">{t.emoji}</div>
                  <div className="text-xl font-black">{t.value}</div>
                  <div className="text-xs text-muted-foreground">{t.label}</div>
                  {t.extra ? <div className="mt-0.5">{t.extra}</div> : null}
                </div>
              ))}
            </div>
          </section>

          <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="What you did" icon={ListChecks} tone="text-emerald-500">
              <MetricLineChart data={dayPoints} color="var(--chart-1)" label="Completed workouts" unit="" compact maxValue={reportChartGeometry(dayPoints).max} />
              {data.categories.length ? (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {data.categories.map((c) => (
                    <li key={c.category} className="rounded-full border border-border px-3 py-1 text-xs font-semibold">{titleCase(c.category)} · {c.count}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-muted-foreground">No completed workouts this week.</p>
              )}
              <Link to="/logbook" search={{ filter: "completed", view: "list" as const }} className="mt-3 inline-block text-sm font-bold text-primary">View my workouts →</Link>
            </Card>

            <Card title="What you didn't do" icon={CircleSlash} tone="text-amber-500">
              {data.notCompleted.length || data.untrained.length ? (
                <ul className="space-y-1.5 text-sm">
                  {data.notCompleted.map((m) => <li key={m.name + m.date}>⏳ Scheduled, not completed: <strong>{m.name}</strong> ({fmt(m.date)})</li>)}
                  {data.untrained.map((c) => <li key={c}>🕳️ No {titleCase(c)} in the last 14 days</li>)}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">Nothing outstanding this week.</p>
              )}
              <Link to="/logbook" search={{ filter: "all", view: "calendar" as const }} className="mt-3 inline-block text-sm font-bold text-primary">Open Calendar →</Link>
            </Card>

          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Training Load" icon={Gauge} tone="text-violet-500">
              <MetricLineChart data={loadPoints} color="var(--chart-5)" label="Logged sessions" unit="" compact maxValue={reportChartGeometry(loadPoints).max} />
              <p className="mt-2 text-sm"><strong>{data.load.state}</strong> — {LOAD_TEXT[data.load.state]}</p>
              <p className="text-xs text-muted-foreground">Logged sessions per week (last point = this report).</p>
              <Link to="/training-load-science" className="mt-2 inline-block text-sm font-bold text-primary">How Training Load works →</Link>
            </Card>

            <Card title="Check-ins & coming up" icon={CalendarDays} tone="text-sky-500">
              <p className="text-sm">📝 {data.checkins.days} check-in day{data.checkins.days === 1 ? "" : "s"}{data.checkins.avgScore !== null ? ` · average Smarty Score ${data.checkins.avgScore}` : ""}</p>
              {data.upcoming.length ? (
                <ul className="mt-2 space-y-1 text-sm">
                  {data.upcoming.map((u) => <li key={u.name + u.date}>🗓️ {fmt(u.date)}: <strong>{u.name}</strong></li>)}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">Nothing scheduled in the next 7 days.</p>
              )}
              <Link to="/smarty-checkins" className="mt-3 inline-block text-sm font-bold text-primary">Smarty Check-ins →</Link>
            </Card>
          </div>
          </div>

          {report ? null : <LiveReadinessCard />}

          <Card title="Smarty Coach suggestions" icon={Brain}>
            <div className="grid gap-3 md:grid-cols-2">
              {report ? null : <CoachTodayTip />}
              {data.tips.map((t) => (
                <div key={t.id} className="rounded-xl border border-border border-l-4 border-l-primary p-3">
                  <p className="font-bold">{t.emoji} {t.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{t.body}</p>
                  <a href={t.href} className="mt-2 inline-block text-sm font-bold text-primary">{t.label} →</a>
                </div>
              ))}
            </div>
          </Card>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><ClipboardCheck className="h-3.5 w-3.5" /> This report is also sent to your inbox and email every Monday morning.</p>
        </div>
      )}
    </div>
  );
}
