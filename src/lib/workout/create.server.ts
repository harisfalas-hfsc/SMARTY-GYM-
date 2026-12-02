import type { SupabaseClient } from "@supabase/supabase-js";
import { knownLimitations, limitationLabel } from "./limitations";
import { EQUIPMENT, FITNESS_LEVELS, PROFILE_GOALS, labelFor } from "@/lib/coach-options";
import {
  CATEGORY_FORMATS,
  difficultyLabel,
  type Category,
  type EquipmentMode,
  type Format,
  type StrengthFocus,
} from "@/lib/workout/spec";
import { resolveDifficulty } from "@/lib/workout/programming";
import { wodRationale } from "@/lib/wod-cycle";
import { whyThisSession } from "@/lib/coach-rules/why";
import { loadPerformanceOverview } from "@/lib/performance.server";
import { parseCombinedFocus } from "./muscle-spread";
import { combinationFits, combinationShortageMessage } from "./combined-picks";
import { levelMainMinimum, levelMinSets } from "./member-quality";

export type CoachRequest = {
  goal?: string;
  mood?: string;
  minutes?: number;
  location?: string;
  equipment?: string[];
  equipmentOther?: string;
  focus?: string;
  /** Specific muscle inside the focus (e.g. quads for Legs). */
  muscle?: string;
  format?: string;
  note?: string;
  /** When false, the athlete's library likes/dislikes are ignored for this session. */
  useLibraryPreferences?: boolean;
  level?: string;
  /** Workout of the Day overrides — bypasses goal/level mapping. */
  wod?: {
    category: Category;
    stars: number;
    focus?: StrengthFocus | null;
    date: string;
    cycleDay: number;
    variant?: string;
  };
};

export const GOAL_TO_CATEGORY: Record<string, Category> = {
  strength: "STRENGTH",
  muscle: "MUSCLE BUILDING",

  calorie: "CALORIE BURNING",
  cardio: "CARDIO",
  metabolic: "METABOLIC",
  challenge: "CHALLENGE",
  mobility: "MOBILITY & STABILITY",
  pilates: "PILATES",
  recovery: "RECOVERY",
};

const BODYWEIGHT_ONLY = new Set(["bodyweight"]);

/** Three stars, three levels: 1 beginner, 2 intermediate, 3 advanced. */
const LEVEL_STARS: Record<string, number> = {
  beginner: 1,
  intermediate: 2,
  advanced: 3,
};

const GOAL_CATEGORIES: Record<string, string[]> = {
  fat_loss: ["CALORIE BURNING", "METABOLIC", "CARDIO"],
  muscle_gain: ["MUSCLE BUILDING", "STRENGTH"],
  strength: ["STRENGTH"],
  endurance: ["CARDIO", "METABOLIC"],
  conditioning: ["CALORIE BURNING", "METABOLIC", "CARDIO", "CHALLENGE"],
  mobility: ["MOBILITY & STABILITY", "PILATES", "RECOVERY"],
  toning: ["MUSCLE BUILDING", "PILATES", "CALORIE BURNING"],
  performance: ["STRENGTH", "CHALLENGE", "METABOLIC"],
  health: ["CARDIO", "MOBILITY & STABILITY", "PILATES", "RECOVERY"],
};
function goalServedBy(goal: string, category: string): boolean {
  return (GOAL_CATEGORIES[goal] ?? []).includes(String(category).toUpperCase());
}

/** REQUESTED difficulty only — mood never enters here. */
function requestedStarsFor(
  profile: { experience?: string | null; fitness_level?: string | null } | null,
  requested?: string,
) {
  const level = (profile?.fitness_level ?? profile?.experience ?? "").toLowerCase();
  const key =
    requested && LEVEL_STARS[requested]
      ? requested
      : level.includes("adv")
        ? "advanced"
        : level.includes("inter")
          ? "intermediate"
          : "beginner";
  return LEVEL_STARS[key]!;
}




/**
 * Builds and stores a workout for one athlete.
 * Works with both the request-scoped (RLS) client and the service-role client,
 * so the cron scheduler and the interactive coach share one engine.
 */
export async function createWorkoutForUser(
  supabase: SupabaseClient<never, never, never>,
  userId: string,
  data: CoachRequest,
): Promise<{ id: string; name: string; category: Category }> {
  const db = supabase as unknown as SupabaseClient;
  const engine = await import("@/lib/workout/generate.server");

  const goal = String(data.goal ?? "strength");
  const mood = String(data.mood ?? "normal");
  let minutes = Math.max(5, Math.min(120, Number(data.minutes) || 30));
  let equipmentIds = (Array.isArray(data.equipment) ? data.equipment : ["bodyweight"]).map(String);
  let equipmentMode: EquipmentMode =
    equipmentIds.length && equipmentIds.every((e) => BODYWEIGHT_ONLY.has(e))
      ? "BODYWEIGHT"
      : "EQUIPMENT";

  const equipmentOther = String(data.equipmentOther ?? "").slice(0, 200);

  let category: Category = GOAL_TO_CATEGORY[goal] ?? "STRENGTH";

  const [{ data: profile }, { data: recent }, { data: feedback }, { data: setLogs }] =
    await Promise.all([
      db.from("profiles").select("*").eq("id", userId).maybeSingle(),
      db
        .from("workouts")
        .select("name,category,created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(120),
      db
        .from("workout_feedback")
        .select("rpe,difficulty_rating,feeling,enjoyed,would_repeat,comment,created_at,workouts(name,category)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(8),
      db
        .from("set_logs")
        .select("exercise_name,set_number,reps,weight_kg,seconds,completed_at")
        .eq("user_id", userId)
        .order("completed_at", { ascending: false })
        .limit(60),
    ]);


  const prof = (profile ?? null) as Record<string, unknown> | null;
  const history = (recent as { name: string; category: string }[] | null) ?? [];
  const feedbackRows =
    (feedback as
      | Array<{
          rpe: number | null;
          difficulty_rating: string | null;
          feeling: string | null;
          enjoyed: string | null;
          would_repeat: string | null;
          comment: string | null;
          workouts?: { name?: string | null; category?: string | null } | null;
        }>
      | null) ?? [];
  const feedbackLines = feedbackRows.map((f) => {
    const w = f.workouts;
    const bits = [
      f.rpe !== null && f.rpe !== undefined
        ? `effort RPE ${f.rpe}/10`
        : f.difficulty_rating
          ? `felt ${f.difficulty_rating}`
          : null,
      f.feeling ? `state after: ${f.feeling}` : null,
      f.enjoyed ? `enjoyed: ${f.enjoyed} (preference only — never a load modifier)` : null,
      f.would_repeat ? `would repeat: ${f.would_repeat} (preference only)` : null,
      f.comment ? `comment: "${f.comment}"` : null,
    ].filter(Boolean);
    return `${w?.category ?? "workout"} — ${w?.name ?? "session"}: ${bits.join(", ")}`;
  });

  // Progressive overload: best logged set per movement, most recent first.
  const perfRows =
    (setLogs as Array<{
      exercise_name: string;
      set_number: number;
      reps: number | null;
      weight_kg: number | null;
      seconds: number | null;
      completed_at: string;
    }> | null) ?? [];
  const bestByExercise = new Map<string, string>();
  for (const row of perfRows) {
    if (bestByExercise.has(row.exercise_name)) continue;
    const bits = [
      row.reps ? `${row.reps} reps` : null,
      row.weight_kg ? `${row.weight_kg} kg` : null,
      row.seconds ? `${row.seconds} sec` : null,
    ].filter(Boolean);
    if (!bits.length) continue;
    bestByExercise.set(
      row.exercise_name,
      `${row.exercise_name}: last logged ${bits.join(" @ ")} (set ${row.set_number}, ${row.completed_at.slice(0, 10)})`,
    );
  }
  const performanceLines = [...bestByExercise.values()].slice(0, 12);

  const useLibraryPrefs =
    data.useLibraryPreferences ?? (prof?.["use_library_preferences"] as boolean | null) ?? true;
  const favoriteIds = useLibraryPrefs
    ? ((prof?.["favorite_exercise_ids"] as string[] | null) ?? []).slice(0, 25)
    : [];
  const dislikedIds = useLibraryPrefs
    ? ((prof?.["disliked_exercise_ids"] as string[] | null) ?? []).slice(0, 40)
    : [];
  const pickedIds = [...favoriteIds, ...dislikedIds];
  const libraryNames = new Map<string, string>();
  if (pickedIds.length) {
    const { data: picked } = await db.from("exercises").select("id,name").in("id", pickedIds);
    for (const row of (picked as Array<{ id: string; name: string }> | null) ?? [])
      libraryNames.set(row.id, row.name);
  }
  const favoriteLibrary = favoriteIds.map((id) => libraryNames.get(id)).filter(Boolean) as string[];
  const dislikedLibrary = dislikedIds.map((id) => libraryNames.get(id)).filter(Boolean) as string[];


  const requestedLevel = String(data.level ?? "auto");
  let requestedStars = requestedStarsFor(
    (prof as never) ?? null,
    requestedLevel === "auto" ? undefined : requestedLevel,
  );
  let focus = (data.focus as StrengthFocus | undefined) ?? null;


  if (data.wod) {
    // WOD: the programming (category, difficulty, focus) is identical for
    // everyone; only the EXECUTION is personal (equipment, location, mood,
    // limitations, history).
    category = data.wod.category;
    requestedStars = data.wod.stars;
    focus = data.wod.focus ?? null;
  }

  // Requested difficulty -> athlete state -> effective difficulty. Mood softens
  // by one level, never below beginner, for coach sessions and WOD alike.
  const { effectiveStars } = resolveDifficulty(requestedStars, mood);
  const stars = effectiveStars;

  const usedNames = history.map((r) => r.name);

  // Variety: exercises already programmed in the last few sessions.
  const { data: recentHtml } = await db
    .from("workouts")
    .select("main_workout")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(4);
  const recentIds = [
    ...new Set(
      ((recentHtml as Array<{ main_workout: string | null }> | null) ?? [])
        .flatMap((r) => [...(r.main_workout ?? "").matchAll(/\{\{exercise:([^:}]+):/g)])
        .map((m) => m[1]!),
    ),
  ].slice(0, 120);

  const requestedFormat = data.format as Format | undefined;
  const format =
    requestedFormat && CATEGORY_FORMATS[category].includes(requestedFormat) ? requestedFormat : null;

  // Smarty Coach no longer asks where you train: the chosen equipment alone
  // decides (a home gym or carried kit is as valid as a gym). "any" = no
  // location filter. WOD keeps its portable "anywhere" default.
  const location = data.location ? String(data.location) : data.wod ? "anywhere" : "any";

  /**
   * Archive reuse: when another athlete already received a workout built from an
   * identical brief, clone it instead of spending an AI generation. The athlete
   * must never have had that workout before — no repeats, ever.
   */
  type ArchivedWorkout = {
    name: string;
    format: string | null;
    duration_label: string | null;
    description_html: string | null;
    instructions_html: string | null;
    tips_html: string | null;
    main_workout: string | null;
    equipment: string[] | null;
    needs_review: boolean | null;
    review_warnings: string[] | null;
  };

  /**
   * PERSONAL CONTEXT GATE: an archived workout may only be reused when nothing
   * personal would have changed the programming. Limitations, active library
   * likes/dislikes, logged performance and a non-neutral mood all make the
   * session athlete-specific, so those requests always generate fresh.
   */
  const personalContext =
    Boolean(((prof?.["limitations"] as string[] | null) ?? []).length) ||
    favoriteIds.length > 0 ||
    dislikedIds.length > 0 ||
    performanceLines.length > 0 ||
    feedbackLines.length > 0 ||
    (mood !== "normal" && mood !== "");

  let reused: ArchivedWorkout | null = null;
  if (!data.note && !data.muscle && !focus?.includes(" + ") && !equipmentOther && !data.wod && !personalContext) {
    const usedSet = new Set(usedNames);
    const sameEquipment = [...equipmentIds].sort().join("|");
    let candidates = db
      .from("workouts")
      .select(
        "name,format,duration_label,description_html,instructions_html,tips_html,main_workout,equipment,needs_review,review_warnings",
      )
      .eq("category", category)
      .eq("difficulty_stars", stars)
      .eq("duration_min", minutes)
      .eq("needs_review", false)
      .neq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(40);
    candidates = location === "any" ? candidates.is("location", null) : candidates.eq("location", location);
    candidates = focus ? candidates.eq("focus", focus) : candidates.is("focus", null);
    if (format) candidates = candidates.eq("format", format);
    const { data: pool } = await candidates;
    reused =
      ((pool as ArchivedWorkout[] | null) ?? []).find(
        (w) =>
          !usedSet.has(w.name) &&
          Boolean(w.main_workout) &&
          [...(w.equipment ?? [])].sort().join("|") === sameEquipment,
      ) ?? null;
  }

  const built =
    reused ??
    (await engine.generateWorkoutContent(
      db as never,
      {
        category,
        format,
        equipmentMode,
        selectedEquipment: equipmentIds,
        ...(equipmentOther ? { customEquipmentRaw: equipmentOther } : {}),
        stars,
        minutes,
        focus,
        muscle: data.muscle ?? null,
        // Members choose their muscles: the owner's list first, library fill for thin muscles.
        ...(data.wod ? {} : { libraryFill: true }),
        ...(data.note ? { note: String(data.note).slice(0, 500) } : {}),
        favoriteIds,
        dislikedIds,
        recentIds,
        location,
        mood,
        athlete: {
          name: (prof?.["display_name"] as string) ?? null,
          age: (prof?.["age"] as number) ?? null,
          gender: (prof?.["gender"] as string) ?? null,
          height_cm: (prof?.["height_cm"] as number) ?? null,
          weight_kg: (prof?.["weight_kg"] as number) ?? null,
          fitness_level:
            (prof?.["fitness_level"] as string) ?? (prof?.["experience"] as string) ?? null,
          primary_goal: (prof?.["primary_goal"] as string) ?? null,
          secondary_goal: (prof?.["secondary_goal"] as string) ?? null,
          favorite_library: favoriteLibrary,
          disliked_library: dislikedLibrary,
          recent_performance: performanceLines,
          limitations: (prof?.["limitations"] as string[]) ?? null,
          pregnancy_stage: (prof?.["pregnancy_stage"] as string | null) ?? null,
          limitation_clearance: Boolean(prof?.["limitation_clearance"]),
          location,
          mood,
          recent_feedback: feedbackLines,
        },
      },
      usedNames,
    ));

  /**
   * "Why this session": the visible half of the adaptation. Built from the same
   * logged evidence the engine used, so the member can see what changed and why.
   */
  let coachRationale: string[] = [];
  if (data.wod) {
    // The WOD is programmed, never scaled: explain the periodization instead.
    coachRationale = wodRationale({
      cycleDay: data.wod.cycleDay,
      category: data.wod.category,
      focus: data.wod.focus ?? null,
      variant: data.wod.variant ?? null,
    });
  }
  else {
    try {
      const overview = await loadPerformanceOverview(db as never, userId);
      coachRationale = whyThisSession({
        readiness: overview.readiness.state,
        overallLoad: overview.load.overall,
        averageRpe: averageRpe(feedbackRows),
        recentFeelings: feedbackRows.map((f) => f.feeling).filter(Boolean) as string[],
        deprioritizedFormats: feedbackRows
          .filter((f) => f.would_repeat === "No")
          .map((f) => f.workouts?.category ?? "")
          .filter(Boolean),
        avoidedExercises: dislikedLibrary,
        favoredExercises: favoriteLibrary,
        loggedSessions: overview.loggedSessions,
        limitationLabels: knownLimitations((prof?.["limitations"] as string[] | null) ?? []).map(
          limitationLabel,
        ),
        autoLevelLabel:
          requestedLevel === "auto"
            ? labelFor(FITNESS_LEVELS, (prof?.["fitness_level"] as string | null) ?? null) || null
            : null,
        autoStars: requestedLevel === "auto" ? stars : null,
        servedGoals: [prof?.["primary_goal"], prof?.["secondary_goal"]]
          .map((g) => String(g ?? ""))
          .filter((g) => g && goalServedBy(g, category))
          .map((g) => labelFor(PROFILE_GOALS, g)),
      });
    } catch {
      // Explanation is additive: never block a generation on it.
    }
  }


  const anyBuilt = built as Record<string, unknown>;
  const durationLabel = (anyBuilt["duration"] ?? anyBuilt["duration_label"] ?? null) as
    | string
    | null;
  const warnings = (anyBuilt["warnings"] ?? anyBuilt["review_warnings"] ?? []) as string[];

  const { data: inserted, error } = await db
    .from("workouts")
    .insert({
      user_id: userId,
      name: built.name,
      category,
      format: built.format,
      focus,
      difficulty_stars: stars,
      difficulty_label: difficultyLabel(stars),
      duration_min: minutes,
      duration_label: durationLabel,
      equipment: equipmentIds,
      location: location === "any" ? null : location,
      mood,
      description_html: built.description_html,
      instructions_html: built.instructions_html,
      tips_html: built.tips_html,
      main_workout: built.main_workout,
      needs_review: Boolean(anyBuilt["needs_review"]),
      review_warnings: warnings,
      coach_rationale: coachRationale,

      status: "created",
      is_wod: Boolean(data.wod),
      wod_date: data.wod?.date ?? null,
      wod_cycle_day: data.wod?.cycleDay ?? null,
      wod_variant: data.wod?.variant ?? null,
    } as never)
    .select("id,name")
    .single();
  if (error) throw new Error(error.message);
  const row = inserted as { id: string; name: string };
  return { id: row.id, name: row.name, category };
}

/** Mean of the effort answers we actually have. Never guessed from nothing. */
function averageRpe(rows: Array<{ rpe: number | null }>): number | null {
  const values = rows.map((r) => r.rpe).filter((v): v is number => typeof v === "number");
  if (!values.length) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/** A physically impossible combination is a settings choice, not a failed job to retry overnight. */
export async function preflightCombinedRequest(db: SupabaseClient, userId: string, data: CoachRequest): Promise<void> {
  if (!data.focus?.includes(" + ") || data.wod) return;
  const selections = parseCombinedFocus(data.focus);
  const category = GOAL_TO_CATEGORY[String(data.goal ?? "strength")] ?? "STRENGTH";
  if (selections.length !== 2 || !["STRENGTH", "MUSCLE BUILDING"].includes(category))
    throw new Error("Choose two valid muscle groups for your muscle combination.");
  const { data: profile } = await db.from("profiles").select("*").eq("id", userId).maybeSingle();
  const { loadAllExercises, filterPool, resolveCustomEquipment } = await import("./pool.server");
  const { buildSessionPlan } = await import("./programming");
  const { starsToLevel } = await import("./spec");
  const { finisherMinimumMinutes } = await import("./finisher-length");
  const all = await loadAllExercises(db);
  const equipment = data.equipment ?? ["bodyweight"];
  const equipmentMode = equipment.every((e) => e === "bodyweight") ? "BODYWEIGHT" : "EQUIPMENT";
  const stars = resolveDifficulty(requestedStarsFor(profile, data.level === "auto" ? undefined : data.level), data.mood ?? "normal").effectiveStars;
  const level = starsToLevel(stars);
  const minutes = Math.max(5, Math.min(120, Number(data.minutes) || 30));
  const format = "REPS & SETS";
  const usePreferences = data.useLibraryPreferences ?? profile?.use_library_preferences ?? true;
  const pool = filterPool(all, {
    category, format, selectedEquipment: equipment, equipmentMode, level,
    focus: data.focus as StrengthFocus,
    customEquipment: resolveCustomEquipment(all, data.equipmentOther ?? ""),
    dislikedIds: usePreferences ? profile?.disliked_exercise_ids ?? [] : [],
    limitations: {
      limitations: knownLimitations(profile?.limitations ?? []),
      pregnancyStage: profile?.pregnancy_stage ?? null,
      clearance: Boolean(profile?.limitation_clearance),
    },
    location: data.location ?? "any", age: profile?.age ?? null,
    libraryFill: true,
  });
  const plan = buildSessionPlan({ category, format, level, stars, minutes, focus: data.focus as StrengthFocus, mood: data.mood ?? "normal", equipmentCount: equipment.length });
  const finMin = finisherMinimumMinutes(stars);
  const hasFinisher = Boolean(plan.finisher) && minutes - finMin >= 15;
  const mainMinutes = hasFinisher ? minutes - finMin : minutes;
  const minSets = level === "all" ? 2 : levelMinSets(level);
  const fitCount = Math.max(3, Math.floor(mainMinutes * 60 / (minSets * (45 + plan.main.restSec[0]))));
  const finCount = hasFinisher ? Math.max(3, plan.finisherCount[0]) : 0;
  const mainMinimum = Math.max(Math.min(levelMainMinimum(level), fitCount), hasFinisher ? finCount + 1 : 3);
  if (!combinationFits(pool, data.focus, mainMinimum, finCount)) {
    const equipmentLabel = equipment.map((id) => labelFor(EQUIPMENT, id)).join(" + ");
    throw new Error(combinationShortageMessage(pool, data.focus, mainMinimum, finCount, equipmentLabel));
  }
}
