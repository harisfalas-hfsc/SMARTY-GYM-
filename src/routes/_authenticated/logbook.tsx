import { iconInk, iconTone } from "@/lib/icon-tone";
import { PremiumGate } from "@/components/PremiumGate";
import { DayCheckinNote } from "@/components/checkins/CheckinsPanel";
import { DayActivityList } from "@/components/logbook/DayActivityList";
import { useQuery } from "@tanstack/react-query";
import { loadActivity } from "@/lib/logbook/activity-reads";
import { demoActivityOn, demoWorkouts, isSampleId } from "@/lib/logbook/demo-activity";
import { eventsByDay } from "@/lib/logbook/activity";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useRemoteData } from "@/lib/remote-data";
import { useOnlineStatus } from "@/lib/connectivity";
import { supabase } from "@/integrations/supabase/client";
import { isSupabaseConfigured } from "@/integrations/supabase/config";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useServerFn } from "@tanstack/react-start";
import { setWorkoutMeta, setWorkoutStatus } from "@/lib/coach.functions";
import { toast } from "sonner";
import { MAX_STARS, normalizeStars } from "@/lib/workout/spec";
import {
  Loader2,
  Star,
  Clock,
  Heart,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ListFilter,
  CalendarDays,
  Dumbbell,
  TrendingUp,
  CalendarRange,
  CalendarCheck,
  Check,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";

function FilterHeading({ children }: { children: import("react").ReactNode }) {
  return (
    <p className="mb-1 mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground first:mt-0">
      {children}
    </p>
  );
}

function FilterRow({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: import("react").ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className="flex w-full items-center gap-2 rounded-lg px-2 py-3 text-left text-sm hover:bg-muted"
    >
      <Check className={`h-4 w-4 shrink-0 text-primary ${on ? "opacity-100" : "opacity-0"}`} />
      {children}
    </button>
  );
}
import { PeriodTrendChart } from "@/components/performance/PeriodTrendChart";
import {
  formatDate,
  formatMonthYear,
  formatWeekdayLong,
  scheduleTone,
  SCHEDULE_TONE_DOT,
  SCHEDULE_TONE_LABEL,
  SCHEDULE_TONE_TEXT,
} from "@/lib/date-format";
import {
  LOGBOOK_FILTERS as FILTERS,
  LOGBOOK_SOURCES as SOURCES,
  anchorDate,
  dayKey,
  equipmentOptions as equipmentOptionsOf,
  filterMenuLabel,
  filterRows,
  matchesFilter as matches,
  parseFilters,
  parseSources,
  sourceLabel,
  workoutSource,
  type LogbookFilter as Filter,
  type LogbookSource as Source,
} from "@/lib/logbook/rows";
import { equipmentBadges } from "@/lib/format/labels";
import { belongsInLogbook } from "@/lib/logbook/rows";
import { getSessionLoads } from "@/lib/performance.functions";
import { ProgressSection } from "@/components/progress/ProgressSection";
import { InsightsCard } from "@/components/progress/InsightsSection";
import { MobileWeeklyActivity } from "@/components/home/MobileWeeklyActivity";
import { SessionDebriefDialog } from "@/components/workout/SessionDebriefDialog";
import { PendingGenerationCard } from "@/components/workout/PendingGenerationCard";
import { getSessionFeedback, type SessionFeedback } from "@/lib/feedback.functions";
import { getLocalWorkouts } from "@/lib/local-workouts";

type View = "list" | "calendar" | "progress";
type LogSearch = { filter: string; view: View; equip?: string; src?: string };


export const Route = createFileRoute("/_authenticated/logbook")({
  validateSearch: (search: Record<string, unknown>): LogSearch => ({
    filter: String(search["filter"] ?? "all"),
    equip: String(search["equip"] ?? "all"),
    src: String(search["src"] ?? "all"),
    view:
      search["view"] === "calendar" || search["view"] === "scheduled"
        ? ("calendar" as const)
        : search["view"] === "progress"
          ? ("progress" as const)
          : ("list" as const),

  }),
  head: () => ({
    meta: [
      { title: "Logbook | SMARTYGYM Training History" },
      {
        name: "description",
        content:
          "Your complete training record, bringing workouts, performance, progress, records and planning together.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Logbook | SMARTYGYM Training History" },
      { property: "og:description", content: "Your SMARTYGYM workouts, calendar, progress and weekly Insights in one place." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Logbook,
});

type Row = {
  id: string;
  name: string;
  category: string;
  duration_min: number;
  difficulty_stars: number;
  difficulty_label: string | null;
  mood: string | null;
  status: string;
  is_favorite: boolean | null;
  scheduled_at: string | null;
  completed_at: string | null;
  created_at: string;
  is_wod: boolean | null;
  created_by: string | null;
  equipment: string[] | null;
  is_shared?: boolean | null;
  community_source_id?: string | null;
  creator_name?: string | null;
  workout_feedback: Array<{ difficulty_rating: string | null; feeling: string | null }>;
};

/** Origin tag colours: Smarty Workouts, Smarty Coach, Build It Yourself, from Shared Workouts. */
const SOURCE_STYLE: Record<string, string> = {
  smarty: "border-sky-400/60 bg-sky-400/10 text-sky-400",
  coach: "border-violet-400/60 bg-violet-400/10 text-violet-400",
  own: "border-emerald-400/60 bg-emerald-400/10 text-emerald-400",
  // Everything to do with sharing is yellow, so it never reads like the violet Smarty Coach tag.
  community: "border-yellow-400/60 bg-yellow-400/10 text-yellow-400",
};

const SOURCE_DOT: Record<Source, string> = {
  smarty: "bg-primary",
  coach: "bg-violet-400",
  own: "bg-emerald-400",
};

/** Calendar marks: a done workout is covered by the day's activity tick, so only open workouts get a dot. */
type DotKind = "scheduled" | "missed" | "created";
const DOT_CLASS: Record<DotKind, string> = {
  scheduled: SCHEDULE_TONE_DOT.upcoming,
  missed: SCHEDULE_TONE_DOT.missed,
  created: "bg-muted-foreground/50",
};
const DOT_LABEL: Record<DotKind, string> = {
  scheduled: "Workout planned",
  missed: "Planned but missed",
  created: "Saved, not done yet",
};
function dotKind(r: Row): DotKind | null {
  if (r.status === "completed") return null;
  const tone = scheduleTone(r.scheduled_at, false);
  if (tone === "missed") return "missed";
  if (tone) return "scheduled";
  return "created";
}

function StatusLine({ r }: { r: Row }) {
  if (r.status === "completed") {
    return (
      <span className="inline-flex items-center gap-1 text-primary">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> Completed {formatDate(r.completed_at)}
      </span>
    );
  }
  const tone = scheduleTone(r.scheduled_at, false);
  if (tone) {
    return (
      <span className={`inline-flex items-center gap-1 font-semibold ${SCHEDULE_TONE_TEXT[tone]}`}>
        <CalendarClock className="h-3.5 w-3.5 shrink-0" />
        {SCHEDULE_TONE_LABEL[tone]} {formatDate(r.scheduled_at)}
      </span>
    );
  }
  return <span className="text-muted-foreground">Not done</span>;
}

function WorkoutCard({
  r,
  onToggleFavorite,
  actions,
}: {
  r: Row;
  onToggleFavorite?: (id: string, next: boolean) => void;
  actions?: React.ReactNode;
}) {
  const sample = isSampleId(r.id);
  const Wrap = ({ children }: { children: React.ReactNode }) =>
    sample ? (
      <div className="block flex-1 p-4">{children}</div>
    ) : (
      <Link
        to="/workout/$workoutId"
        params={{ workoutId: r.id }}
        className="block flex-1 p-4 transition hover:bg-blue-50 dark:hover:bg-blue-500/10"
      >
        {children}
      </Link>
    );
  return (
    <div className="app-card relative flex h-full flex-col overflow-hidden">
      <Wrap>
        <div className="flex items-center justify-between gap-2 pr-10">
          <p className="truncate text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
            {r.category}
          </p>
          <span className="shrink-0 text-[11px] text-muted-foreground">
            Created {formatDate(r.created_at)}
          </span>
        </div>

        <p className="mt-1 pr-10 font-bold leading-tight">{r.name}</p>
        <p className="mt-1 flex flex-wrap gap-1">
          <span
            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${
              SOURCE_STYLE[workoutSource(r)]
            }`}
          >
            {sourceLabel(r)}
          </span>
          {r.is_shared && (workoutSource(r) === "own" || workoutSource(r) === "coach") ? (
            <span className="inline-flex items-center rounded-full border border-yellow-400/60 bg-yellow-400/10 px-2 py-0.5 text-[10px] font-bold text-yellow-400">
              Shared by you
            </span>
          ) : null}
        </p>

        <div className="mt-2 grid grid-cols-3 items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <Clock className="h-3.5 w-3.5 shrink-0" />
            {r.duration_min} min
          </span>
          <span className="inline-flex items-center gap-0.5">
            {Array.from({ length: MAX_STARS }).map((_, i) => (
              <Star
                key={i}
                className={`h-3 w-3 ${
                  i < normalizeStars(r.difficulty_stars)
                    ? "fill-primary text-primary"
                    : "text-muted-foreground/30"
                }`}
              />
            ))}
          </span>
          <span className="justify-self-end text-right">
            <StatusLine r={r} />
          </span>
        </div>

        {r.equipment?.length ? (
          <div className="mt-2 flex flex-wrap gap-1">
            {equipmentBadges(r.equipment).shown.map((e) => (
              <span
                key={e}
                className="rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold capitalize text-primary"
              >
                {e}
              </span>
            ))}
            {equipmentBadges(r.equipment).overflow ? (
              <span className="rounded-full border border-border px-2 py-0.5 text-[10px] text-muted-foreground">
                +{equipmentBadges(r.equipment).overflow}
              </span>
            ) : null}
          </div>
        ) : null}

        {r.mood || r.workout_feedback?.[0]?.difficulty_rating ? (
          <p className="mt-2 text-xs text-muted-foreground">
            {[
              r.mood ? `mood: ${r.mood}` : null,
              r.workout_feedback?.[0]?.difficulty_rating
                ? `felt ${r.workout_feedback[0]!.difficulty_rating}`
                : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        ) : null}
        {sample ? (
          <p className="mt-2 text-[11px] text-muted-foreground">Sample — preview only, not saved.</p>
        ) : null}
      </Wrap>

      {actions ? <div className="px-4 pb-4">{actions}</div> : null}

      <button
        type="button"
        aria-label={r.is_favorite ? "Remove from favourites" : "Mark as favourite"}
        aria-pressed={Boolean(r.is_favorite)}
        disabled={sample}
        onClick={() => onToggleFavorite?.(r.id, !r.is_favorite)}
        className="absolute right-2 top-2 grid h-10 w-10 place-items-center rounded-full text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
      >
        <Heart className={`h-5 w-5 ${r.is_favorite ? "fill-destructive text-destructive" : ""}`} />
      </button>
    </div>
  );
}

function DayActions({
  r,
  onComplete,
  onReschedule,
  onClear,
  busy,
}: {
  r: Row;
  onComplete: (id: string) => void;
  onReschedule: (id: string, iso: string) => void;
  onClear: (id: string) => void;
  busy: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(() =>
    r.scheduled_at ? new Date(r.scheduled_at).toISOString().slice(0, 16) : "",
  );

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 items-center">
        <Button
          variant="ghost"
          className="h-auto min-w-0 rounded-none px-1 py-1 text-xs font-semibold text-primary hover:bg-transparent hover:text-primary/80"
          disabled={busy}
          onClick={() => onComplete(r.id)}
        >
          Mark done
        </Button>
        <Button
          variant="ghost"
          className="h-auto min-w-0 rounded-none px-1 py-1 text-xs font-semibold text-primary hover:bg-transparent hover:text-primary/80"
          disabled={busy}
          onClick={() => setOpen((v) => !v)}
        >
          Reschedule
        </Button>
        <Button
          variant="ghost"
          className="h-auto min-w-0 rounded-none px-1 py-1 text-xs font-semibold text-destructive hover:bg-transparent hover:text-destructive/80"
          disabled={busy || !r.scheduled_at}
          onClick={() => onClear(r.id)}
        >
          Remove
        </Button>
      </div>
      {open ? (
        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
          <input
            type="datetime-local"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="h-11 w-full min-w-0 rounded-xl border border-input bg-background px-3 text-sm"
          />
          <Button
            className="h-11 w-full rounded-xl sm:w-auto sm:px-6"
            disabled={busy || !draft}
            onClick={() => {
              onReschedule(r.id, new Date(draft).toISOString());
              setOpen(false);
            }}
          >
            Save date
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function MonthGrid({
  cursor,
  byDay,
  selected,
  onSelect,
  onlyScheduled,
  inRange,
  activityDays,
}: {
  cursor: Date;
  byDay: Map<string, Row[]>;
  selected: string;
  onSelect: (key: string) => void;
  onlyScheduled?: boolean;
  /** When given, highlights every day of the selected period. */
  inRange?: (key: string) => boolean;
  /** Days with at least one recorded activity (any kind). */
  activityDays?: Set<string>;
}) {

  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7; // Monday-first
  const days = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
  const cells: Array<Date | null> = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from(
      { length: days },
      (_, i) => new Date(cursor.getFullYear(), cursor.getMonth(), i + 1),
    ),
  ];
  const today = dayKey(new Date());

  return (
    <>
      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[10px] uppercase tracking-wide text-muted-foreground">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (!d) return <span key={`e${i}`} />;
          const key = dayKey(d);
          const items = byDay.get(key) ?? [];
          const dotted = items.flatMap((r) => { const k = dotKind(r); return k ? [{ r, k }] : []; });
          const isSelected = inRange ? inRange(key) : key === selected;
          const dim = onlyScheduled && items.length === 0;
          return (
            <button
              type="button"
              key={key}
              onClick={() => onSelect(key)}
              className={`min-h-14 rounded-xl border p-1 text-left text-[10px] transition ${
                isSelected
                  ? "border-primary bg-primary/10"
                  : key === today
                    ? "border-primary/60"
                    : "border-border"
              } ${dim ? "opacity-40" : ""}`}
            >
              <span className="flex items-center justify-between gap-0.5">
                <span className="font-bold">{d.getDate()}</span>
                {activityDays?.has(key) ? (
                  <span aria-label="You did something" className="grid h-4 w-4 place-items-center rounded-full bg-brand-blue text-[9px] leading-none text-primary-foreground">✓</span>
                ) : null}
              </span>
              <span className="mt-1.5 flex flex-wrap gap-1">
                {dotted.slice(0, 3).map(({ r, k }) => (
                  <span key={r.id} aria-label={DOT_LABEL[k]} className={`h-2.5 w-2.5 rounded-full ${DOT_CLASS[k]}`} />
                ))}
                {dotted.length > 3 ? (
                  <span className="text-[9px] leading-none text-muted-foreground">+{dotted.length - 3}</span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}

/** The full key, always shown, so every mark on the calendar can be read at a glance. */
function Legend({ showActivity = true }: { showActivity?: boolean }) {
  const items: [string, React.ReactNode][] = [];
  if (showActivity) items.push(["You did something — tap the day to see what", <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-brand-blue text-[9px] leading-none text-primary-foreground">✓</span>]);
  items.push(
    [`${DOT_LABEL.scheduled} for that day`, <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${DOT_CLASS.scheduled}`} />],
    [`${DOT_LABEL.missed}`, <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${DOT_CLASS.missed}`} />],
    [`${DOT_LABEL.created}`, <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${DOT_CLASS.created}`} />],
    ["Today", <span className="h-4 w-4 shrink-0 rounded-md border-2 border-primary/60" />],
  );
  return (
    <div className="mt-4 rounded-xl border border-border p-3">
      <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">How to read the calendar</p>
      <ul className="mt-2 space-y-1.5 text-sm">
        {items.map(([label, mark]) => (
          <li key={label} className="grid grid-cols-[1.25rem_minmax(0,1fr)] items-center gap-2">
            <span className="grid place-items-center">{mark}</span>
            <span>{label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

type SessionLoad = {
  workoutId: string;
  attempt: number;
  performedAt: string;
  rpe: number | null;
  strengthLoad: number | null;
  conditioningLoad: number | null;
  durationSeconds: number | null;
};

type PeriodTotals = {
  sessions: number;
  strength: number | null;
  conditioning: number | null;
  avgRpe: number | null;
  minutes: number | null;
};

/** Adds up only what was actually recorded — nothing is estimated. */
function summariseSessions(list: SessionLoad[]): PeriodTotals {
  const sum = (pick: (s: SessionLoad) => number | null) => {
    const values = list.map(pick).filter((v): v is number => v !== null);
    return values.length ? values.reduce((a, b) => a + b, 0) : null;
  };
  const strength = sum((s) => s.strengthLoad);
  const conditioning = sum((s) => s.conditioningLoad);
  const rpes = list.map((s) => s.rpe).filter((v): v is number => v !== null);
  const seconds = sum((s) => s.durationSeconds);
  return {
    sessions: list.length,
    strength,
    conditioning,
    avgRpe: rpes.length ? Math.round((rpes.reduce((a, b) => a + b, 0) / rpes.length) * 10) / 10 : null,
    minutes: seconds === null ? null : Math.round(seconds / 60),
  };
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border p-2">
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="font-bold">{value}</p>
    </div>
  );
}

function PeriodSummary({
  title,
  totals,
  completedCount,
  sessions,
  start,
  end,
  onClear,
}: {
  title: string;
  totals: PeriodTotals;
  completedCount: number;
  sessions: SessionLoad[];
  start: string;
  end: string;
  onClear?: () => void;
}) {
  const [view, setView] = useState<"numbers" | "graph">("numbers");
  const n = (v: number | null, suffix = "") =>
    v === null ? "Not logged" : `${Math.round(v).toLocaleString()}${suffix}`;
  return (
    <div className="app-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold">{title}</p>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setView(view === "numbers" ? "graph" : "numbers")}
          >
            {view === "numbers" ? "View as graph" : "View numbers"}
          </Button>
          {onClear ? (
            <Button variant="ghost" size="sm" onClick={onClear}>
              Back to one day
            </Button>
          ) : null}
        </div>
      </div>
      {view === "numbers" ? (
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Tile label="Completed" value={String(completedCount)} />
          <Tile label="Sessions logged" value={String(totals.sessions)} />
          <Tile label="Strength volume" value={n(totals.strength, " kg")} />
          <Tile label="Conditioning work" value={n(totals.conditioning, " sec")} />
          <Tile label="Average RPE" value={totals.avgRpe === null ? "Not logged" : `${totals.avgRpe} / 10`} />
          <Tile label="Recorded duration" value={n(totals.minutes, " min")} />
        </div>
      ) : (
        <div className="mt-3">
          <PeriodTrendChart sessions={sessions} start={start} end={end} />
        </div>
      )}
    </div>
  );
}


function CalendarView({
  rows: realRows,
  sessions,
  onToggleFavorite,
  actions,
  busy,
}: {
  rows: Row[];
  sessions: SessionLoad[];
  onToggleFavorite: (id: string, next: boolean) => void;
  actions: {
    complete: (id: string) => void;
    reschedule: (id: string, iso: string) => void;
    clear: (id: string) => void;
  };
  busy: boolean;
}) {
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [start, setStart] = useState<string>(() => dayKey(new Date()));
  const [end, setEnd] = useState<string | null>(null);
  const [selectionMode, setSelectionMode] = useState<"day" | "period" | "scheduled">("day");
  // Preview only: sample workouts so planned, missed and saved marks can be seen. Never saved.
  const [samples, setSamples] = useState<Row[]>([]);
  useEffect(() => { if (demoActivityOn()) setSamples(demoWorkouts(new Date()) as Row[]); }, []);
  const rows = useMemo(() => [...realRows, ...samples], [realRows, samples]);

  const byDay = useMemo(() => {
    const map = new Map<string, Row[]>();
    for (const r of rows) {
      const key = dayKey(anchorDate(r));
      map.set(key, [...(map.get(key) ?? []), r]);
    }
    return map;
  }, [rows]);

  function pick(key: string) {
    if (selectionMode === "day") {
      setStart(key);
      setEnd(null);
      return;
    }
    if (end) {
      setStart(key);
      setEnd(null);
      return;
    }
    if (key < start) {
      setEnd(start);
      setStart(key);
    } else if (key === start) {
      setEnd(null);
    } else {
      setEnd(key);
    }
  }

  const { user: activityUser } = useAuth();
  const monthStart = cursor.toISOString();
  const monthEnd = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1).toISOString();
  const monthActivity = useQuery({
    queryKey: ["logbook-month-activity", activityUser?.id, monthStart],
    enabled: Boolean(activityUser),
    queryFn: () => loadActivity(activityUser!.id, monthStart, monthEnd),
  });
  const activityDays = useMemo(() => new Set(eventsByDay(monthActivity.data ?? []).keys()), [monthActivity.data]);
  const inRange = (key: string) => (end ? key >= start && key <= end : key === start);
  const periodRows = rows.filter((r) => inRange(dayKey(anchorDate(r))));
  const periodSessions = sessions.filter((s) => inRange(dayKey(new Date(s.performedAt))));
  const totals = summariseSessions(periodSessions);
  const completedCount = periodRows.filter((r) => r.status === "completed").length;

  return (
    <div className="space-y-4">
      <div className="app-card p-4">
        <div className="mb-3 grid grid-cols-3 gap-2" aria-label="Calendar selection mode">
          {([
            { id: "day", label: "Day", Icon: CalendarDays },
            { id: "period", label: "Date range", Icon: CalendarRange },
            { id: "scheduled", label: "Scheduled", Icon: CalendarCheck },
          ] as const).map(({ id, label, Icon }) => (
            <Button
              key={id}
              type="button"
              variant={selectionMode === id ? "default" : "secondary"}
              className="h-11 w-full min-w-0 rounded-2xl px-2"
              onClick={() => { setSelectionMode(id); setEnd(null); }}
            >
              <Icon className={`h-4 w-4 shrink-0 ${selectionMode === id ? "" : iconInk(label)}`} />
              <span className="truncate text-xs sm:text-sm">{label}</span>
            </Button>
          ))}
        </div>
        <p className="mb-3 rounded-xl bg-muted/60 px-3 py-2 text-sm text-foreground">
          {selectionMode === "day"
            ? "Day: tap any day to see what you did and which workouts were planned."
            : selectionMode === "period"
              ? end
                ? "Date range: showing everything between the two days. Tap a day to start again."
                : "Date range: tap the first day, then the last day, to see that whole stretch together."
              : "Scheduled: only the workouts you planned for a date, month by month."}
        </p>
        {selectionMode === "scheduled" ? null : (
        <>
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <p className="font-bold">{formatMonthYear(cursor)}</p>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <MonthGrid
          cursor={cursor}
          byDay={byDay}
          selected={start}
          onSelect={pick}
          inRange={inRange}
          activityDays={activityDays}
        />
        <Legend />
                </>
        )}
      </div>

      {selectionMode === "scheduled" ? (
        <ScheduledView rows={rows} onToggleFavorite={onToggleFavorite} actions={actions} busy={busy} />
      ) : (
      <>
      <h2 className="px-1 text-lg font-bold">
        {end
          ? `${formatDate(`${start}T00:00:00`)} → ${formatDate(`${end}T00:00:00`)}`
          : formatWeekdayLong(new Date(`${start}T00:00:00`))}
      </h2>
      <DayActivityList start={start} end={end ?? start} />
      {!end ? <DayCheckinNote date={start} /> : null}

      <section className="space-y-3" aria-label="Workouts">
        <p className="px-1 text-base font-bold">Workouts {end ? "on these days" : "on this day"}</p>
        {periodRows.length === 0 ? (
          <div className="app-card p-5 text-center text-sm text-muted-foreground">
            No workouts planned or done {end ? "on these days" : "on this day"}.
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {periodRows.map((r) => (
              <li key={r.id}>
                <WorkoutCard
                  r={r}
                  onToggleFavorite={onToggleFavorite}
                  actions={
                    isSampleId(r.id) ? undefined : (
                      <DayActions
                        r={r}
                        busy={busy}
                        onComplete={actions.complete}
                        onReschedule={actions.reschedule}
                        onClear={actions.clear}
                      />
                    )
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <PeriodSummary
        title="Training numbers"
        totals={totals}
        completedCount={completedCount}
        sessions={periodSessions}
        start={start}
        end={end ?? start}
        onClear={end ? () => { setSelectionMode("day"); setEnd(null); } : undefined}
      />
      </>
      )}
    </div>
  );
}


/** Scheduled-only calendar: hops month by month through everything you planned. */
function ScheduledView({
  rows,
  onToggleFavorite,
  actions,
  busy,
}: {
  rows: Row[];
  onToggleFavorite: (id: string, next: boolean) => void;
  actions: {
    complete: (id: string) => void;
    reschedule: (id: string, iso: string) => void;
    clear: (id: string) => void;
  };
  busy: boolean;
}) {
  const scheduled = useMemo(
    () =>
      rows
        .filter((r) => Boolean(r.scheduled_at))
        .sort((a, b) => new Date(a.scheduled_at!).getTime() - new Date(b.scheduled_at!).getTime()),
    [rows],
  );

  const months = useMemo(() => {
    const keys = new Set<string>();
    for (const r of scheduled) {
      const d = new Date(r.scheduled_at!);
      keys.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
    }
    return [...keys].sort();
  }, [scheduled]);

  const nowKey = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;
  const [index, setIndex] = useState(() => {
    const i = months.findIndex((m) => m >= nowKey);
    return i === -1 ? Math.max(months.length - 1, 0) : i;
  });

  const byDay = useMemo(() => {
    const map = new Map<string, Row[]>();
    for (const r of scheduled) {
      const key = dayKey(new Date(r.scheduled_at!));
      map.set(key, [...(map.get(key) ?? []), r]);
    }
    return map;
  }, [scheduled]);

  if (!months.length) {
    return (
      <div className="app-card p-8 text-center">
        <p className="text-muted-foreground">
          Nothing scheduled yet. Open a workout and pick a date to plan it.
        </p>
        <Button asChild className="mt-4 h-11 rounded-2xl">
          <Link to="/create-your-own-workout">Create your own workout</Link>
        </Button>
      </div>
    );
  }

  const safeIndex = Math.min(index, months.length - 1);
  const monthKey = months[safeIndex]!;
  const [y, m] = monthKey.split("-").map(Number);
  const cursor = new Date(y!, m! - 1, 1);
  const monthRows = scheduled.filter((r) => {
    const d = new Date(r.scheduled_at!);
    return d.getFullYear() === y && d.getMonth() === m! - 1;
  });

  return (
    <div className="space-y-4">
      <div className="app-card p-4">
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Previous scheduled month"
            disabled={safeIndex === 0}
            onClick={() => setIndex(safeIndex - 1)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="text-center">
            <p className="font-bold">{formatMonthYear(cursor)}</p>
            <p className="text-[11px] text-muted-foreground">
              {monthRows.length} workout{monthRows.length === 1 ? "" : "s"} scheduled
            </p>
            <p className="text-[11px] text-muted-foreground">
              Month {safeIndex + 1} of {months.length} containing scheduled workouts
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Next scheduled month"
            disabled={safeIndex >= months.length - 1}
            onClick={() => setIndex(safeIndex + 1)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {months.length > 1 ? (
          <label className="mt-3 block text-xs font-semibold text-muted-foreground">
            Jump to a scheduled month
            <select
              value={safeIndex}
              onChange={(event) => setIndex(Number(event.target.value))}
              className="mt-1 h-11 w-full rounded-xl border border-coach-line bg-background px-3 text-sm font-semibold text-foreground"
            >
              {months.map((key, monthIndex) => {
                const [year, month] = key.split("-").map(Number);
                return (
                  <option key={key} value={monthIndex}>
                    {formatMonthYear(new Date(year!, month! - 1, 1))}
                  </option>
                );
              })}
            </select>
          </label>
        ) : null}

        <MonthGrid cursor={cursor} byDay={byDay} selected="" onSelect={() => {}} onlyScheduled />
        <Legend showActivity={false} />
      </div>

      <ul className="grid gap-3 sm:grid-cols-2">
        {monthRows.map((r) => (
          <li key={r.id}>
            <WorkoutCard
              r={r}
              onToggleFavorite={onToggleFavorite}
              actions={
                isSampleId(r.id) ? undefined : <DayActions
                  r={r}
                  busy={busy}
                  onComplete={actions.complete}
                  onReschedule={actions.reschedule}
                  onClear={actions.clear}
                />
              }
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Logbook() {
  return (
    <PremiumGate>
      <LogbookContent />
    </PremiumGate>
  );
}

function LogbookContent() {
  const { filter, view } = Route.useSearch();
  const equip = Route.useSearch().equip ?? "all";
  const src = Route.useSearch().src ?? "all";
  const navigate = useNavigate({ from: "/logbook" });
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [workoutsOpen, setWorkoutsOpen] = useState(false);
  const saveMeta = useServerFn(setWorkoutMeta);
  const saveStatus = useServerFn(setWorkoutStatus);
  const readFeedback = useServerFn(getSessionFeedback);
  const { user } = useAuth();
  // Marking a workout done from the logbook opens the same debrief the player uses,
  // so a session logged here still carries effort + feel data into load and progress.
  const [debrief, setDebrief] = useState<{
    workoutId: string;
    attempt: number;
    initial: SessionFeedback | null;
  } | null>(null);

  const openDebrief = useCallback(
    async (workoutId: string) => {
      if (!user?.id) return;
      let attempt = 1;
      let initial: SessionFeedback | null = null;
      try {
        const res = await readFeedback({ data: { workoutId } });
        const fb = (res as { feedback: SessionFeedback | null }).feedback;
        if (fb) {
          attempt = fb.attempt;
          initial = fb;
        }
      } catch {
        /* no answers on record yet — start a fresh debrief */
      }
      setDebrief({ workoutId, attempt, initial });
    },
    [user?.id, readFeedback],
  );

  const loadRows = useCallback(async () => {
    if (!isSupabaseConfigured()) return getLocalWorkouts() as Row[];
    // Only the member's own workouts. Reading "workouts" without this filter would
    // also return other members' shared workouts, which RLS lets any member read.
    const { data: { session } } = await supabase.auth.getSession();
    const uid = session?.user.id;
    if (!uid) return [];
    const { data, error } = await supabase
      .from("workouts")
      .select(
        "id,name,category,duration_min,difficulty_stars,difficulty_label,mood,status,is_favorite,scheduled_at,completed_at,created_at,is_wod,created_by,equipment,removed_from_logbook,is_shared,community_source_id,workout_feedback(difficulty_rating,feeling)",
      )
      .eq("user_id", uid)
      .order("created_at", { ascending: false })
      .limit(300);
    if (error) throw new Error(error.message);
    const rows = ((data as unknown as Row[]) ?? []).filter(belongsInLogbook);
    // Copies saved from Shared Workouts show who shared them.
    const sourceIds = [...new Set(rows.map((r) => r.community_source_id).filter(Boolean))] as string[];
    if (sourceIds.length) {
      const { data: creators } = await supabase
        .from("community_workouts_public")
        .select("id,creator_name")
        .in("id", sourceIds);
      const names = new Map(
        ((creators ?? []) as { id: string | null; creator_name: string | null }[]).map((c) => [c.id, c.creator_name]),
      );
      for (const r of rows) if (r.community_source_id) r.creator_name = names.get(r.community_source_id) ?? null;
    }
    return rows;
  }, []);

  const cached = useRemoteData<Row[]>("logbook:list", loadRows, {
    enabled: !isSupabaseConfigured() || !!user?.id,
  });
  const online = useOnlineStatus();
  const noSavedCopy = !online && cached.error !== null;

  const [filtersOpen, setFiltersOpen] = useState(false);
  useEffect(() => {
    if (!filtersOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [filtersOpen]);

  const active = useMemo(() => parseFilters(filter), [filter]);
  const activeSources = useMemo(() => parseSources(src), [src]);

  // Logged sessions power the calendar's day/period training-load totals.
  const fetchSessionLoads = useServerFn(getSessionLoads);
  const [sessions, setSessions] = useState<SessionLoad[]>([]);
  useEffect(() => {
    if (!user?.id) return;
    let alive = true;
    void fetchSessionLoads({ data: {} })
      .then((res) => {
        if (alive) setSessions(res.sessions as SessionLoad[]);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user?.id, fetchSessionLoads]);

  useEffect(() => {
    if (cached.data) setRows(cached.data);
    else if (!cached.loading) setRows([]);
  }, [cached.data, cached.loading]);


  async function toggleFavorite(id: string, next: boolean) {
    const updated = rows?.map((r) => (r.id === id ? { ...r, is_favorite: next } : r)) ?? [];
    setRows(updated);
    try {
      await saveMeta({ data: { workoutId: id, is_favorite: next } });
    } catch {
      setRows(rows);
      toast.error("Could not save that change. Please try again.");
    }
  }

  async function patchStatus(
    id: string,
    patch: { status?: string; scheduled_at?: string | null },
    optimistic: Partial<Row>,
    message: string,
  ) {
    if (busy) return;
    setBusy(true);
    const before = rows;
    const updated = rows?.map((r) => (r.id === id ? { ...r, ...optimistic } : r)) ?? [];
    setRows(updated);
    try {
      await saveStatus({ data: { workoutId: id, ...patch } });
      toast.success(message);
    } catch {
      setRows(before);
      toast.error("Could not save that change. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const actions = {
    complete: (id: string) =>
      void patchStatus(
        id,
        { status: "completed", scheduled_at: null },
        { status: "completed", scheduled_at: null, completed_at: new Date().toISOString() },
        "Marked as completed.",
      ).then(() => openDebrief(id)),
    reschedule: (id: string, iso: string) =>
      void patchStatus(
        id,
        { status: "scheduled", scheduled_at: iso },
        { status: "scheduled", scheduled_at: iso },
        "Rescheduled.",
      ),
    clear: (id: string) =>
      void patchStatus(
        id,
        { status: "created", scheduled_at: null },
        { status: "created", scheduled_at: null },
        "Removed from the schedule.",
      ),
  };

  function setEquip(next: string) {
    void navigate({ search: (p: LogSearch) => ({ ...p, equip: next }) });
  }

  function setActive(next: Filter[]) {
    const value = next.length ? next.join(",") : "all";
    void navigate({ search: (p: LogSearch) => ({ ...p, filter: value }) });
  }

  function setSources(next: Source[]) {
    const value = next.length ? next.join(",") : "all";
    void navigate({ search: (p: LogSearch) => ({ ...p, src: value }) });
  }

  if (!rows)
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );

  // Multiple filters combine as "any of" — pick favourites + scheduled to see both.
  const filtered = filterRows(rows, { filters: active, sources: activeSources, equipment: equip });
  const equipmentOptions = equipmentOptionsOf(rows);
  const menuLabel = filterMenuLabel(active, equip, activeSources);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-12 lg:max-w-7xl lg:px-10 lg:py-16 xl:max-w-[1440px]">
      <PageHeader
        className="mb-2"
        eyebrow="Your history"
        title="Logbook"
        subtitle="Your complete training record, with workouts, performance, progress, records and planning in one place."
      />

      <div className="mt-4"><MobileWeeklyActivity hideArrow /></div>

      <InsightsCard />

      <PendingGenerationCard />

      {/* Three views, one line on every width. */}
      <div className="mt-5 grid grid-cols-3 gap-2">
        {([
          { id: "list", label: "Workouts", Icon: Dumbbell },
          { id: "calendar", label: "Calendar", Icon: CalendarDays },
          { id: "progress", label: "Progress", Icon: TrendingUp },
        ] as const).map(({ id, label, Icon }) => (
          <Button
            key={id}
            variant={view === id ? "default" : "secondary"}
            className="h-11 w-full min-w-0 rounded-2xl px-2"
            onClick={() => navigate({ search: (p: LogSearch) => ({ ...p, view: id }), resetScroll: false })}
          >
            <Icon className={`h-4 w-4 shrink-0 ${view === id ? "" : iconInk(label)}`} />
            <span className="truncate text-xs sm:text-sm">{label}</span>
          </Button>
        ))}
      </div>

      {view === "progress" ? (
        <div className="mt-4">
          <ProgressSection />
        </div>
      ) : view === "calendar" ? (
        <div className="mt-4">
          <CalendarView
            rows={rows}
            sessions={sessions}
            onToggleFavorite={toggleFavorite}
            actions={actions}
            busy={busy}
          />
        </div>
      ) : (
        <Collapsible open={workoutsOpen} onOpenChange={setWorkoutsOpen} className="mt-4">
          <div className={workoutsOpen ? "sticky top-11 z-30 -mx-1 bg-background/95 px-1 py-1.5 backdrop-blur-sm lg:top-[68px]" : undefined}>
            <CollapsibleTrigger asChild>
              <Button variant="outline" className="app-card h-auto min-h-16 w-full justify-start gap-3 whitespace-normal p-4 text-left text-foreground">
                <Dumbbell className={`h-5 w-5 shrink-0 ${iconInk("Workouts")}`} />
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-black">Your workouts</span>
                  <span className="block text-xs font-normal text-muted-foreground">Created, completed and saved workouts</span>
                </span>
                <ChevronDown className={`h-5 w-5 shrink-0 text-primary transition-transform motion-reduce:transition-none ${workoutsOpen ? "rotate-180" : ""}`} />
              </Button>
            </CollapsibleTrigger>
          </div>
          <CollapsibleContent className="pt-4">
          <div className="mt-2 flex items-center justify-between gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 text-xs"
              aria-label="Filter workouts"
              aria-haspopup="dialog"
              onClick={() => setFiltersOpen(true)}
            >
              <ListFilter className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{menuLabel}</span>
            </Button>
            <span className="shrink-0 text-xs text-muted-foreground">{filtered.length}</span>
          </div>

          {filtersOpen ? (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Filters"
              className="fixed inset-0 z-[60] flex flex-col bg-background"
            >
              <div className="flex items-center justify-between border-b border-border px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
                <h2 className="text-base font-semibold">Filters</h2>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Close filters"
                  onClick={() => setFiltersOpen(false)}
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
              <div className="flex-1 overflow-y-auto px-4 py-3">
                <FilterHeading>Show</FilterHeading>
                <FilterRow on={active.length === 0} onClick={() => setActive([])}>
                  All · {rows.length}
                </FilterRow>
                {FILTERS.map((f) => {
                  const on = active.includes(f.id);
                  return (
                    <FilterRow
                      key={f.id}
                      on={on}
                      onClick={() =>
                        setActive(on ? active.filter((a) => a !== f.id) : [...active, f.id])
                      }
                    >
                      {f.label} · {rows.filter((r) => matches(r, f.id)).length}
                    </FilterRow>
                  );
                })}
                <FilterHeading>Origin</FilterHeading>
                <FilterRow on={activeSources.length === 0} onClick={() => setSources([])}>
                  All origins
                </FilterRow>
                {SOURCES.map((s) => {
                  const on = activeSources.includes(s.id);
                  return (
                    <FilterRow
                      key={s.id}
                      on={on}
                      onClick={() =>
                        setSources(
                          on
                            ? activeSources.filter((a) => a !== s.id)
                            : [...activeSources, s.id],
                        )
                      }
                    >
                      <span
                        className={`inline-block h-2.5 w-2.5 rounded-full ${SOURCE_DOT[s.id]}`}
                      />
                      {s.label} · {rows.filter((r) => workoutSource(r) === s.id).length}
                    </FilterRow>
                  );
                })}
                {equipmentOptions.length ? (
                  <>
                    <FilterHeading>Equipment</FilterHeading>
                    <FilterRow on={equip === "all"} onClick={() => setEquip("all")}>
                      Any equipment
                    </FilterRow>
                    <FilterRow
                      on={equip === "bodyweight"}
                      onClick={() => setEquip(equip === "bodyweight" ? "all" : "bodyweight")}
                    >
                      Bodyweight ·{" "}
                      {rows.filter((r) => (r.equipment ?? []).length === 0).length}
                    </FilterRow>
                    {equipmentOptions.map((eq) => {
                      const on = equip === eq;
                      return (
                        <FilterRow key={eq} on={on} onClick={() => setEquip(on ? "all" : eq)}>
                          <span className="capitalize">{eq}</span> ·{" "}
                          {rows.filter((r) => (r.equipment ?? []).includes(eq)).length}
                        </FilterRow>
                      );
                    })}
                  </>
                ) : null}
              </div>
              <div className="border-t border-border px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="shrink-0 transition-colors active:border-primary active:bg-primary active:text-primary-foreground"
                    onClick={() => {
                      setActive([]);
                      setSources([]);
                      setEquip("all");
                    }}
                  >
                    Reset
                  </Button>
                  <Button
                    type="button"
                    className="w-full transition-transform active:bg-primary-hover active:scale-[0.98]"
                    onClick={() => setFiltersOpen(false)}
                  >
                    Show {filtered.length} workout{filtered.length === 1 ? "" : "s"}
                  </Button>
                </div>
              </div>
            </div>
          ) : null}

          {filtered.length === 0 ? (
            <div className="app-card mt-6 p-8 text-center">
              <p className="text-muted-foreground">
                {noSavedCopy
                  ? "You're offline and this device has no saved copy of your logbook yet. Connect to the internet once and it will be stored here."
                  : active.length
                    ? "No workouts match this filter yet."
                    : "You haven't created a workout yet."}
              </p>
              {!noSavedCopy && (
                <Button asChild className="mt-4 h-11 rounded-2xl">
                  <Link to="/create-your-own-workout">Create your own workout</Link>
                </Button>
              )}
            </div>
          ) : (
            <ul className="mt-4 grid max-h-[70vh] gap-3 overflow-y-auto sm:grid-cols-2" aria-label="Your workout history">
              {filtered.map((r) => (
                <li key={r.id}>
                  <WorkoutCard r={r} onToggleFavorite={toggleFavorite} />
                </li>
              ))}
            </ul>
          )}
          </CollapsibleContent>
        </Collapsible>
      )}

      {debrief ? (
        <SessionDebriefDialog
          open
          onOpenChange={(next) => {
            if (!next) setDebrief(null);
          }}
          workoutId={debrief.workoutId}
          attempt={debrief.attempt}
          initial={debrief.initial}
        />
      ) : null}
    </div>
  );
}
