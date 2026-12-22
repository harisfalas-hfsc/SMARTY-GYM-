import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Loader2,
  Sparkles,
  Target,
  HeartPulse,
  Clock,
  Dumbbell,
  Flame,
  Heart,

} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { generateWorkout, nameWorkout } from "@/lib/coach.functions";
import { isOnline } from "@/lib/connectivity";
import { setUseLibraryPreferences as saveUseLibraryPreferences } from "@/lib/preferences.functions";
import { Link } from "@tanstack/react-router";
import { GeneratingDialog } from "@/components/workout/GeneratingDialog";
import { PendingGenerationCard } from "@/components/workout/PendingGenerationCard";
import { MembershipRequiredDialog } from "@/components/MembershipRequiredDialog";
import { VisitorJoinDialog } from "@/components/VisitorJoinDialog";
import { CoachRecommendationCard } from "@/components/coach/CoachRecommendationCard";
import { levelToStars, starsToLevel } from "@/lib/workout/spec";


import {
  EQUIPMENT,
  GOALS,
  BODY_FOCUS,
  FOCUS_GOALS,

  LEVELS,
  LOW_ENERGY_MOODS,
  MOODS,
  TIMES,
} from "@/lib/coach-options";
import { SPECIFIC_MUSCLES, COMBINABLE_FOCUSES, combinedFocus, type MuscleSelection } from "@/lib/workout/muscle-spread";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { isSupabaseConfigured } from "@/integrations/supabase/config";
import { getMyAccessState } from "@/lib/access.functions";
import { PageHeader } from "@/components/PageHeader";
import { createLocalWorkout } from "@/lib/local-workouts";
import { CheckinPrompt } from "@/components/checkins/CheckinPrompt";
import { ManualWorkoutBuilder } from "@/components/workout/ManualWorkoutBuilder";

export const Route = createFileRoute("/_authenticated/create-your-own-workout")({
  validateSearch: (s: Record<string, unknown>): { mode?: "coach" | "build" } =>
    s["mode"] === "build" ? { mode: "build" } : {},
  head: () => ({
    meta: [
      { title: "Create Your Own Workout — your personal workout today" },
      {
        name: "description",
        content:
          "Answer your goal, mood, time and equipment and get a personalised workout built from a 1,300+ exercise library.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Create Your Own Workout — SMARTYGYM" },
      { property: "og:description", content: "Build your session around your goals, equipment and time." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CoachPage,
});

function Chip({
  active,
  onClick,
  children,
  disabled = false,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`flex h-12 w-full items-center justify-start truncate whitespace-nowrap rounded-2xl border px-2.5 text-left text-[13px] font-semibold leading-none transition sm:text-sm ${
        active
          ? "border-primary bg-primary text-primary-foreground shadow-sm"
          : "border-border bg-background text-foreground"
      }`}
    >
      {children}
    </Button>
  );
}

function QuestionCard({
  step,
  icon: Icon,
  title,
  hint,
  children,
}: {
  step: number;
  icon: React.ElementType;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="app-card p-5 sm:p-6">
      <div className="mb-4 flex items-start gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary mobile-accent-${(step - 1) % 4}`}>
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className={`text-[11px] font-bold uppercase tracking-[0.18em] text-primary mobile-accent-${(step - 1) % 4}`}>
            Step {step}
          </p>
          <h2 className="text-lg font-extrabold leading-tight">{title}</h2>
          {hint ? <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p> : null}
        </div>
      </div>
      {children}
    </section>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">{children}</div>;
}

function CoachPage() {
  const navigate = useNavigate();
  const { mode } = Route.useSearch();
  const run = useServerFn(generateWorkout);
  const runNaming = useServerFn(nameWorkout);
  const [goal, setGoal] = useState<string>("");
  const [focus, setFocus] = useState<string>("");
  const [muscle, setMuscle] = useState<string>("");
  const [selections, setSelections] = useState<MuscleSelection[]>([]);
  // Second specific muscle inside one broad focus (e.g. Upper Body → Chest + Shoulders); sent as a two-target combination.
  const [pairMuscle, setPairMuscle] = useState<string>("");
  function toggleFocus(id: string) {
    const current = selections.length ? selections : focus ? [{ focus, muscle }] : [];
    const next = current.some((s) => s.focus === id)
      ? current.filter((s) => s.focus !== id)
      : !COMBINABLE_FOCUSES.includes(id) || current.some((s) => !COMBINABLE_FOCUSES.includes(s.focus))
        ? [{ focus: id, muscle: "" }]
        : current.length < 2 ? [...current, { focus: id, muscle: "" }] : current;
    setSelections(next);
    setPairMuscle("");
    setFocus(next[0]?.focus ?? "");
    setMuscle(next[0]?.muscle ?? "");
  }
  const muscleOptions = SPECIFIC_MUSCLES[focus] ?? [];
  const showFocus = FOCUS_GOALS.includes(goal);

  const [mood, setMood] = useState<string>("");
  const [minutes, setMinutes] = useState<number | null>(null);
  const [equipment, setEquipment] = useState<string[]>([]);
  const [otherEquipment, setOtherEquipment] = useState("");
  const [useLibraryPreferences, setUseLibraryPreferences] = useState<boolean | null>(null);

  const [busy, setBusy] = useState(false);
  const [generationDialogOpen, setGenerationDialogOpen] = useState(false);
  const [namingWorkoutId, setNamingWorkoutId] = useState<string | null>(null);
  const [workoutName, setWorkoutName] = useState("");
  const [namingBusy, setNamingBusy] = useState(false);
  const [namingInfo, setNamingInfo] = useState<{
    category: string; format: string | null; difficulty_stars: number;
    duration_min: number; equipment: string[];
  } | null>(null);
  useEffect(() => {
    setNamingInfo(null);
    if (!namingWorkoutId || !isSupabaseConfigured()) return;
    let alive = true;
    void supabase
      .from("workouts")
      .select("category,format,difficulty_stars,duration_min,equipment")
      .eq("id", namingWorkoutId)
      .maybeSingle()
      .then(({ data }) => {
        if (alive && data) setNamingInfo(data as never);
      });
    return () => {
      alive = false;
    };
  }, [namingWorkoutId]);
  const [name, setName] = useState<string>("");
  const [level, setLevel] = useState<string>("");
  const [confirmHard, setConfirmHard] = useState(false);
  const [resuming, setResuming] = useState(false);
  const [wodMode, setWodMode] = useState(false);
  const [profileReady, setProfileReady] = useState<boolean | null>(null);
  const [premium, setPremium] = useState<boolean | null>(null);
  const [membershipOpen, setMembershipOpen] = useState(false);
  const [visitor, setVisitor] = useState(false);


  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setProfileReady(true);
      setPremium(true);
      return;
    }
    void (async () => {
      const { data: s } = await supabase.auth.getSession();
      if (!s.session) {
        // Visitors explore the full page; the final "create" step asks them to join.
        setVisitor(true);
        setProfileReady(true);
        setPremium(false);
        return;
      }
      try {
        const access = await getMyAccessState();
        setProfileReady(
          access.profileComplete && access.healthAcknowledged && access.readinessComplete,
        );
        setPremium(access.premium);
      } catch {
        setProfileReady(null);
      }
    })();
  }, []);




  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;
      const { data } = await supabase
        .from("profiles")
        .select("display_name,wod_mode")
        .eq("id", auth.user.id)
        .maybeSingle();
      const p = data as {
        display_name?: string | null;
        wod_mode?: boolean | null;
      } | null;
      if (!p) return;
      setName(p.display_name ?? "");
      setWodMode(false);
    })();
  }, []);

  useEffect(() => {
    setResuming(localStorage.getItem("smarty:generating") === "1");
  }, []);

  function toggleEquipment(id: string) {
    setEquipment((prev) => (prev.includes(id) ? prev.filter((e) => e !== id) : [...prev, id]));
  }

  const canGenerate = Boolean(
    goal &&
      mood &&
      minutes &&
      equipment.length > 0 &&
      level &&
      useLibraryPreferences !== null &&
      (!showFocus || focus),
  );

  async function generate(levelOverride?: string) {
    if (busy || wodMode) return;
    const request = {
      goal,
      ...(showFocus ? { focus: selections.length === 2 ? combinedFocus(selections) : selections.length < 2 && muscle && pairMuscle ? combinedFocus([{ focus, muscle }, { focus, muscle: pairMuscle }]) : focus } : {}),
      ...(showFocus && selections.length < 2 && !pairMuscle && muscle && muscleOptions.some((m) => m.id === muscle) ? { muscle } : {}),

      mood,
      minutes: minutes ?? undefined,
      equipment: equipment.length ? equipment : ["bodyweight"],
      equipmentOther: equipment.includes("other") ? otherEquipment.trim() : "",
      useLibraryPreferences: useLibraryPreferences ?? false,

      level: levelOverride ?? level,
    };
    if (!isOnline()) {
      // Building a workout needs Smarty Coach on the server, so we never fake it.
      toast.error("You appear to be offline. Connect to the internet to build a workout.");
      return;
    }
    setBusy(true);
    setGenerationDialogOpen(true);
    setResuming(false);
    localStorage.setItem("smarty:generating", "1");
    try {
      if (!isSupabaseConfigured()) {
        const workout = createLocalWorkout(request);
        navigate({ to: "/workout/$workoutId", params: { workoutId: workout.id } });
        return;
      }
      const res = await run({ data: request });
      if (res.notes?.length) toast.info(res.notes[0]);
      // Mandatory step: the member names the workout before seeing it.
      setWorkoutName("");
      setNamingWorkoutId(res.id);
    } catch (e) {
      // Never expose the internal cause — the recovery system delivers it.
      toast.error(
        e instanceof Error && /snag|per day|membership|Training Profile|readiness|acknowledgement|muscle combination/i.test(e.message)
          ? e.message
          : "We hit a temporary snag building your workout. Your answers are safe, we are already on it, and it will arrive shortly.",
      );
    } finally {
      localStorage.removeItem("smarty:generating");
      setGenerationDialogOpen(false);
      setBusy(false);
    }
  }

  /** Mandatory naming step — the workout only opens once it has the member's name. */
  async function confirmName() {
    if (!namingWorkoutId || namingBusy) return;
    const trimmed = workoutName.trim().replace(/\s+/g, " ");
    if (trimmed.length < 2 || trimmed.length > 60) {
      toast.error("Give your workout a name between 2 and 60 characters.");
      return;
    }
    setNamingBusy(true);
    try {
      await runNaming({ data: { workoutId: namingWorkoutId, name: trimmed } });
      const id = namingWorkoutId;
      setNamingWorkoutId(null);
      navigate({ to: "/workout/$workoutId", params: { workoutId: id } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save the name. Try again.");
    } finally {
      setNamingBusy(false);
    }
  }

  function requestGenerate() {
    if (!canGenerate) {
      toast.error("Please answer all required questions first.");
      return;
    }
    if (premium === false) {
      setMembershipOpen(true);
      return;
    }
    if (level === "advanced" && LOW_ENERGY_MOODS.includes(mood)) {
      setConfirmHard(true);
      return;
    }
    void generate();
  }


  const modeToggle = (
    <div className="app-card mb-6 grid grid-cols-2 gap-2 p-1.5">
      {(["coach", "build"] as const).map((m) => (
        <button
          key={m}
          type="button"
          onClick={() => navigate({ to: "/create-your-own-workout", search: { mode: m }, replace: true })}
          className={`h-11 rounded-2xl text-sm font-extrabold transition-colors ${
            (mode ?? "coach") === m ? "bg-primary text-primary-foreground" : "text-muted-foreground"
          }`}
        >
          {m === "coach" ? "Smarty Coach" : "Build It Yourself"}
        </button>
      ))}
    </div>
  );

  if (profileReady === false) {
    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-12 lg:max-w-7xl lg:px-10 lg:py-16 xl:max-w-[1440px]">
        <PageHeader
          className="mb-6"
          eyebrow="Create Your Own Workout"
          title="Complete your training profile first"
          subtitle="Your workout builds around you, so it needs your profile before the first workout."
        />
        <div className="app-card p-5 text-center">
          <p className="text-sm text-muted-foreground">
            Your age, level, goal, equipment, environment, session length and health
            acknowledgement are required once. After that, every workout combines your profile with
            the questions you answer here.
          </p>
          <Button asChild className="mt-4 h-14 w-full rounded-2xl text-base font-extrabold">
            <Link to="/profile">Complete Training Profile</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (mode === "build") {
    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-12 lg:max-w-7xl lg:px-10 lg:py-16 xl:max-w-[1440px]">
        <PageHeader
          className="mb-6"
          eyebrow="Create Your Own Workout"
          title={name ? `${name}, what's your workout today?` : "What's your workout today?"}
          subtitle="Choose your own exercises from the Exercise Library for every part of your workout."
        />
        {modeToggle}
        {premium ? <CheckinPrompt /> : null}
        {visitor ? (
          <VisitorJoinDialog open={membershipOpen} onOpenChange={setMembershipOpen} title="Your workout is one step away" text="Join SmartyGym or log in to create this workout and save it to your Logbook." />
        ) : (
          <MembershipRequiredDialog open={membershipOpen} onOpenChange={setMembershipOpen} />
        )}
        <ManualWorkoutBuilder premium={premium} onLocked={() => setMembershipOpen(true)} />
      </div>
    );
  }


  return (

    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-12 lg:max-w-7xl lg:px-10 lg:py-16 xl:max-w-[1440px]">
      <PageHeader
        className="mb-6"
        eyebrow="Create Your Own Workout"
        title={name ? `${name}, what's your workout today?` : "What's your workout today?"}
        subtitle="Your workout builder already knows your profile. Answer below, or let it decide for you."
      />

      {modeToggle}
        {premium ? <CheckinPrompt /> : null}

      <PendingGenerationCard />

      {resuming && !busy ? (
        <div className="mb-5 rounded-2xl border border-coach-line bg-primary/5 p-4 text-sm">
          <p className="font-semibold">A workout was being built when you left.</p>
          <p className="mt-1 text-muted-foreground">
            Your workout finishes on the server, so it keeps going even if you close the page. Check
            your{" "}
            <button
              type="button"
              className="font-semibold text-primary underline"
              onClick={() => navigate({ to: "/logbook", search: { filter: "all" as const, view: "list" as const } })}
            >
              logbook
            </button>{" "}
            — if it isn't there, generate again.
          </p>
        </div>
      ) : null}

      <GeneratingDialog open={busy && generationDialogOpen} onLeave={() => setGenerationDialogOpen(false)} />

      <Dialog open={namingWorkoutId !== null} onOpenChange={() => undefined}>
        <DialogContent
          hideClose className="rounded-3xl"
          onInteractOutside={(e) => e.preventDefault()}
          onEscapeKeyDown={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle className="text-xl font-extrabold">Your workout is ready</DialogTitle>
            <DialogDescription>
              One last step — name your workout. This name stays with it in your logbook and
              anywhere you share it.
            </DialogDescription>
          </DialogHeader>
          {namingInfo ? (
            <div className="space-y-2 rounded-2xl border border-border bg-muted/40 p-3 text-xs">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-bold text-foreground">{namingInfo.category.toUpperCase()}</span>
                <span className="text-muted-foreground">•</span>
                <span className="font-medium text-wod-format">{namingInfo.format || "General"}</span>
                <span className="text-muted-foreground">•</span>
                <span className="font-medium capitalize text-foreground">{starsToLevel(namingInfo.difficulty_stars)}</span>
                <span className="text-muted-foreground">•</span>
                <span className="font-medium text-wod-duration">{namingInfo.duration_min} min</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {(() => {
                  const eq = (namingInfo.equipment ?? []).filter((i: string) => i.toLowerCase() !== "bodyweight");
                  return eq.length === 0 ? (
                    <span className="rounded-full bg-wod-bodyweight px-2 py-0.5 font-semibold text-wod-badge-foreground">Bodyweight</span>
                  ) : (
                    eq.map((item: string) => (
                      <span key={item} className="rounded-full bg-wod-equipment px-2 py-0.5 font-semibold capitalize text-wod-badge-foreground">{item}</span>
                    ))
                  );
                })()}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-3 w-3 animate-spin" /> Loading workout details…
            </div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void confirmName();
            }}
            className="space-y-4"
          >
            <Input
              autoFocus
              value={workoutName}
              onChange={(e) => setWorkoutName(e.target.value)}
              placeholder="e.g. Morning Power Session"
              maxLength={60}
              className="h-12 rounded-2xl"
            />
            <Button
              type="submit"
              size="lg"
              className="h-14 w-full rounded-2xl text-base font-extrabold"
              disabled={namingBusy || workoutName.trim().length < 2}
            >
              {namingBusy ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : null}
              Save and open my workout
            </Button>
          </form>
        </DialogContent>
      </Dialog>
      {visitor ? (
          <VisitorJoinDialog open={membershipOpen} onOpenChange={setMembershipOpen} title="Your workout is one step away" text="Join SmartyGym or log in to create this workout and save it to your Logbook." />
        ) : (
          <MembershipRequiredDialog open={membershipOpen} onOpenChange={setMembershipOpen} />
        )}


      {wodMode ? (
        <div className="mb-6 rounded-3xl border border-coach-line bg-primary/5 p-5 text-center">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary">WOD mode is on</p>
          <p className="mt-2 text-sm text-muted-foreground">
            You're following the periodization programme, so two workouts are built for
            you each day. You can still use every workout you already have, but new manual
            generation stays paused until you unsubscribe.
          </p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Button asChild className="h-12 rounded-2xl font-extrabold">
              <Link to="/wod">Open today's workout</Link>
            </Button>
            <Button asChild variant="secondary" className="h-12 rounded-2xl">
              <Link to="/account">Turn WOD mode off</Link>
            </Button>
          </div>
        </div>
      ) : null}

      <div className={`space-y-4${wodMode ? " pointer-events-none opacity-40" : ""}`}>
        <QuestionCard step={1} icon={Target} title="What's your goal today?">
          <Grid>
            {GOALS.map((g) => (
              <Chip key={g.id} active={goal === g.id} onClick={() => setGoal(g.id)}>
                {g.label}
              </Chip>
            ))}
          </Grid>
        </QuestionCard>

        {showFocus ? (
          <QuestionCard
            step={2}
            icon={Dumbbell}
            title={goal === "muscle" ? "Which muscles today?" : "Which part of the body?"}
            hint="The builder only picks exercises that train what you choose."
          >
            <Grid>
              {BODY_FOCUS.map((f) => (
                <Chip key={f.id} active={selections.some((s) => s.focus === f.id)} disabled={selections.length === 2 && COMBINABLE_FOCUSES.includes(f.id) && !selections.some((s) => s.focus === f.id)} onClick={() => toggleFocus(f.id)}>
                  {f.label}
                </Chip>
              ))}
            </Grid>
            {selections.map((selection, index) => {
              const options = SPECIFIC_MUSCLES[selection.focus] ?? [];
              const single = selections.length === 1;
              const isActive = (id: string) => selection.muscle === id || (single && pairMuscle === id);
              const setSpecific = (id: string) => {
                if (single) {
                  const first = selection.muscle;
                  let a = first, b = pairMuscle;
                  if (!id) { a = ""; b = ""; }
                  else if (id === first) { a = b; b = ""; }
                  else if (id === b) b = "";
                  else if (!first) a = id;
                  else b = id;
                  setPairMuscle(b);
                  setSelections((prev) => prev.map((s, at) => at === index ? { ...s, muscle: a } : s));
                  setMuscle(a);
                  return;
                }
                setSelections((prev) => prev.map((s, at) => at === index ? { ...s, muscle: id } : s));
                if (index === 0) setMuscle(id);
              };
              return options.length ? (
              <div key={selection.focus} className="mt-4">
                <p className="mb-2 text-sm text-muted-foreground">{BODY_FOCUS.find((f) => f.id === selection.focus)?.label} — specific muscle (optional{single ? ", up to two" : ""})</p>
                <Grid>
                  <Chip active={!selection.muscle && !(single && pairMuscle)} onClick={() => setSpecific("")}>All muscles</Chip>
                  {options.map((m) => (
                    <Chip key={m.id} active={isActive(m.id)} onClick={() => setSpecific(m.id)}>
                      {m.label}
                    </Chip>
                  ))}
                </Grid>
              </div>
            ) : null;
            })}
          </QuestionCard>
        ) : null}


        <QuestionCard step={showFocus ? 3 : 2} icon={HeartPulse} title="How are you feeling today?">
          <Grid>
            {MOODS.map((m) => (
              <Chip key={m.id} active={mood === m.id} onClick={() => setMood(m.id)}>
                {m.label}
              </Chip>
            ))}
          </Grid>
        </QuestionCard>

        <QuestionCard
          step={showFocus ? 4 : 3}
          icon={Flame}
          title="How hard should it be?"
          hint="Auto blends your profile level with today's mood. Pick a level to override it."
        >
          <div className="grid gap-2.5 sm:grid-cols-2">
            {LEVELS.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setLevel(l.id)}
                className={`min-h-14 rounded-2xl border px-4 py-3 text-left transition ${
                  level === l.id
                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                    : "border-border bg-background"
                }`}
              >
                <span className="block text-sm font-semibold">{l.label}</span>
                <span
                  className={`block text-xs ${level === l.id ? "text-primary-foreground/80" : "text-muted-foreground"}`}
                >
                  {l.hint}
                </span>
              </button>
            ))}
          </div>
          <div className="mt-3">
            <CoachRecommendationCard
              selectedStars={
                level === "auto" || !level
                  ? 2
                  : levelToStars(level as "beginner" | "intermediate" | "advanced")
              }
              onApplyStars={(stars) => setLevel(starsToLevel(stars))}
            />
          </div>
        </QuestionCard>



        <QuestionCard step={showFocus ? 5 : 4} icon={Clock} title="Time available">
          <Grid>
            {TIMES.map((t) => (
              <Chip key={t} active={minutes === t} onClick={() => setMinutes(t)}>
                {t} min
              </Chip>
            ))}
          </Grid>
        </QuestionCard>


        <QuestionCard
          step={showFocus ? 6 : 5}
          icon={Dumbbell}
          title="Equipment available"
          hint="Bodyweight exercises can always be included. Pick Bodyweight only if you have no equipment."
        >
          <Grid>
            {EQUIPMENT.map((e) => (
              <Chip
                key={e.id}
                active={equipment.includes(e.id)}
                onClick={() => toggleEquipment(e.id)}
              >
                {e.label}
              </Chip>
            ))}
          </Grid>
          {equipment.includes("other") ? (
            <div className="mt-3">
              <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                What else do you have? Separate with commas.
              </label>
              <Textarea
                value={otherEquipment}
                onChange={(e) => setOtherEquipment(e.target.value)}
                placeholder="e.g. sandbag, medicine ball, stability ball, rope"
                rows={2}
                className="rounded-2xl"
              />
              <p className="mt-1.5 text-xs text-muted-foreground">
                The builder only uses it if a matching exercise exists in the library.
              </p>
            </div>
          ) : null}
        </QuestionCard>

        <QuestionCard
          step={showFocus ? 7 : 6}
          icon={Heart}
          title="Use my library preferences?"
          hint="Yes: your own likes and dislikes are used too. No: only the SmartyGym default exercises are used."
        >
          <Grid>
            <Chip active={useLibraryPreferences === true} onClick={() => {
                setUseLibraryPreferences(true);
                void saveUseLibraryPreferences({ data: { enabled: true } }).catch(() => undefined);
              }}>
              Yes
            </Chip>
            <Chip active={useLibraryPreferences === false} onClick={() => {
                setUseLibraryPreferences(false);
                void saveUseLibraryPreferences({ data: { enabled: false } }).catch(() => undefined);
              }}>
              No
            </Chip>
          </Grid>
          <p className="mt-2 text-xs text-muted-foreground">
            Mark exercises in the{" "}
            <Link to="/exercise-library" className="font-semibold text-primary">
              Exercise Library
            </Link>
            .
          </p>
        </QuestionCard>


      </div>

      <div className="sticky bottom-4 mt-6">
        <Button
          size="lg"
          className="h-16 w-full rounded-2xl text-base font-extrabold shadow-lg"
          disabled={busy || wodMode || !canGenerate}
          onClick={() => requestGenerate()}
        >
          {busy ? (
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          ) : (
            <Sparkles className="mr-2 h-5 w-5" />
          )}
          {busy ? "Building your workout…" : "Create my workout"}
        </Button>
        {!canGenerate && !busy && !wodMode ? (
          <p className="mt-2 text-center text-xs text-muted-foreground">
            Select goal, mood, difficulty, time and equipment to build your workout.
          </p>
        ) : null}
      </div>

      <AlertDialog open={confirmHard} onOpenChange={setConfirmHard}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Advanced today — are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              You told us you're feeling{" "}
              {MOODS.find((m) => m.id === mood)?.label.toLowerCase() ?? mood}. Advanced means high
              volume, complex movements and short rest. Training hard on a low-energy day raises
              injury risk. The builder can scale it to match how you feel instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setLevel("auto");
                void generate("auto");
              }}
            >
              Scale it to my mood
            </AlertDialogCancel>
            <AlertDialogAction onClick={() => void generate()}>
              Yes, go advanced
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
