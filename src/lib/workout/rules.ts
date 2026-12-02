// THE single SmartyGym rule engine.
// Rule hierarchy when rules conflict: 1 safety/injury, 2 library legality,
// 3 category, 4 format, 5 equipment, 6 location, 7 focus, 8 difficulty,
// 9 human realism & flow, 10 mandatory priority membership, 11 variety.
// Priority membership never overrides category, safety or equipment rules.
// Every per-exercise and per-workout rule is decided here. The exercise pool
// filter, the post-generation validator and the stored-workout audit all call
// these two entry points, so no rule can be applied by one and missed by another.
import * as D from "./doctrine";
import { isBodyweightEquipment, prepAllowed, type PrepSection } from "./prep-vocabulary";
import { isPilatesMainExercise, isTruePilatesMovement } from "./pilates-vocabulary";
import { isStrengthBodyweightListExercise, isStrengthEquipmentListExercise } from "./strength-vocabulary";
import { calorieBurningExcluded, isConditioningListCategory, isConditioningListExercise } from "./conditioning-vocabulary";
import { isPriorityExercise } from "./priority";
import { onMobilityRecoveryList } from "./mobility-recovery-vocabulary";
import { limitationAdmits, limitationDecision, limitationExplanation, type LimitationProfile } from "./limitations";

const isLoadCategory = (c: Category) => c === "STRENGTH" || c === "MUSCLE BUILDING";

/**
 * Categories whose Main Workout / Finisher may use ONLY the owner's required
 * exercise lists (Strength, Conditioning, Pilates, Mobility & Stability, Recovery).
 * In these, 100% of work exercises come from the owner's lists — a hard rule —
 * so the older 70% priority-share preference no longer applies.
 */
export const hasRequiredExerciseList = (c: string) =>
  isLoadCategory(c as Category) || isConditioningListCategory(c as Category) || c === "PILATES" || c === "MOBILITY & STABILITY" || c === "RECOVERY";
import type { Category, DifficultyLevel, Format } from "./spec";

/** Work words that make a "stretch"-named exercise a dynamic movement (pike-to-cobra push-up, dynamic chest stretch). */
const MOVING_WORDS_RE = /\b(push-?up|press|jump|squat|lunge|row|curl|walk|crawl|plank|circles?|swings?|world'?s? greatest|dynamic|reach|march)\b/i;
export const isPassiveStretch = (name: string) =>
  D.PASSIVE_STRETCH_RE.test(name) && !MOVING_WORDS_RE.test(name) && !isTruePilatesMovement(name);

/** Plyometric / cardio drill vocabulary — conditioning, never Strength or Muscle Building work. */
const STRENGTH_BAN_RE =
  /\b(jump|jumping|bound|hop|hopping|burpee|plyo|plyometric|skater|sprint|jacks?|butt kicks?|high knees?|mountain climber|run|running|jog|jogging|skip|skipping|shuffle|march|inchworm|bird dog|crawl)\b/i;


/** Banned everywhere by Haris Falas (2026-11-08): pistol/one-leg squats, Zercher squats, good mornings, hang cleans, plyo/clap push-ups, jump lunges. */
export const OVERCOMPLICATED_RE =
  /\b(pistol|one leg squat|single leg squat|zercher|good morning|hang clean|plyo push|clap push|lunge with jump|jump lunge|plyo squat)\b/i;

export type RuleExercise = D.ExerciseLike & { id?: string; difficulty?: string | null; smarty_tags?: string[] | null; gif_path?: string | null };

/** Every exercise a member sees must show its picture (Haris Falas, 14 Oct 2026). Rows read without the picture column are not judged. */
export const lacksPicture = (e: { gif_path?: string | null }) => "gif_path" in e && !String(e.gif_path ?? "").trim();

export type ExerciseRuleContext = {
  category: Category;
  format: Format;
  level?: DifficultyLevel | null;
  /** Work = Main Workout / Finisher. Activation / Cool Down use the prep vocabulary. */
  section?: "work" | PrepSection;
  bodyweightOnly?: boolean;
  /** Member's Training Profile limitations — rule hierarchy level 1 (safety). */
  limitations?: LimitationProfile;
  /**
   * Member-built Strength / Muscle Building only (library-fill.ts): the owner's
   * Strength list and priority movements come first, and library exercises that
   * train the requested muscles may fill muscles the list cannot cover. Every
   * other rule (safety, picture, realism, equipment, focus, level) still applies.
   */
  libraryFill?: boolean;
};

export const MOMENTUM_CATEGORIES: Category[] = ["CARDIO", "CALORIE BURNING", "METABOLIC", "CHALLENGE"];

/** Every reason a single exercise is illegal in this context (empty = legal). */
const CONDITIONING_NO_GYM = new Set<string>(["CARDIO", "METABOLIC", "CALORIE BURNING", "CHALLENGE"]);
const GYM_KIT = /lever|machine|smith|sled|cable|barbell|trap bar|olympic|assisted|stationary|elliptical|treadmill|ski ?erg|rower|stepmill/i;

const PRIORITY_EXEMPT = new Set<string>(["PILATES", "MOBILITY & STABILITY", "RECOVERY", "MICRO-WORKOUTS"]);
/** Actual running / sprinting — never in general categories. Push to Run and Wheel Run are separate exercises (non-priority). */
const ACTUAL_RUNNING_RE = /\b(run|running|sprints?|sprinting|jog|jogging|shuttle)\b/i;
const NOT_RUNNING_RE = /\b(push to run|wheel run|run release|runners? stretch|sprint lunge)\b/i;

export function exerciseRuleBreaks(e: RuleExercise, ctx: ExerciseRuleContext): string[] {
  const out: string[] = [];
  const section = ctx.section ?? "work";
  if (lacksPicture(e)) out.push(`"${e.name}" has no picture in the exercise library — every workout exercise must show its picture.`);
  // 1. SAFETY — applies to every section and every category before any list,
  //    priority or variety rule. Restricted moves with technique conditions
  //    may stay; blocked moves and uncleared medical restrictions never do.
  if (ctx.limitations && !limitationAdmits(e, ctx.limitations, { allowRestricted: true })) {
    const d = limitationDecision(e, ctx.limitations);
    out.push(limitationExplanation(e.name, d) ?? `"${e.name}" conflicts with your injuries & limitations.`);
  }
  if (section !== "work") {
    if (!prepAllowed(e.name, section))
      out.push(section === "activation" ? `"${e.name}" is not an activation (mobility/stability) exercise.` : `"${e.name}" is not a cool-down stretch or mobility exercise.`);
    if (e.equipment != null && !isBodyweightEquipment(e.equipment))
      out.push(`"${e.name}" uses ${e.equipment} — ${section === "activation" ? "Activation" : "Cool Down"} never uses equipment.`);
    return out;
  }
  // Conditioning categories (Coach Haris, 14 Oct 2026): never gym machines or
  // barbells — only bodyweight or portable kit (kettlebells, dumbbells,
  // medicine balls, TRX, battle ropes, bands, boxes, jump ropes).
  if (CONDITIONING_NO_GYM.has(ctx.category) && e.equipment && GYM_KIT.test(e.equipment))
    out.push(`"${e.name}" uses ${e.equipment} — conditioning work never uses gym machines or barbells.`);
  // PILATES Main Workout: ONLY the 50 exercises on the SmartyGym Pilates list
  // (pilates-vocabulary.ts). The list is the whole vocabulary — nothing else is
  // legal, and every listed exercise is legal (difficulty still applies).
  if (ctx.category === "PILATES") {
    if (!isPilatesMainExercise(e))
      out.push(`"${e.name}" is not on the SmartyGym Pilates exercise list — Pilates main work uses only those 50 exercises.`);
    else if (ctx.level === "beginner" && (e.difficulty ?? "").toLowerCase() === "advanced")
      out.push(`"${e.name}" is advanced material, not for a Beginner session.`);
    return out;
  }
  // MOBILITY & STABILITY / RECOVERY: ONLY the SmartyGym closed lists.
  const mrListed = onMobilityRecoveryList(ctx.category, e);
  if (mrListed === false)
    out.push(`"${e.name}" is not on the SmartyGym ${ctx.category} exercise list — ${ctx.category} work uses only those exercises.`);
  // CALORIE BURNING / CARDIO / METABOLIC / CHALLENGE: ONLY the 60-exercise
  // SmartyGym conditioning list (conditioning-vocabulary.ts); category rules still apply.
  // Coach priority lists (priority.ts, Haris Falas 2026-11-08): every general-category
  // Main Workout / Finisher occurrence must be a priority exercise or approved alias.
  // A priority movement also satisfies the category's closed list; every other
  // category ban below still applies.
  const priority = isPriorityExercise(e);
  // Strength / Muscle Building already use ONLY the owner's Strength & Muscle
  // Hypertrophy list (or a priority movement) — checked below — so the priority
  // list is a preference there, never a second whitelist that empties the list.
  const general = !PRIORITY_EXEMPT.has(ctx.category) && !isLoadCategory(ctx.category);
  if (general && !priority)
    out.push(`"${e.name}" is not a coach priority exercise — Main Workout and Finisher use only the priority lists.`);
  if (general && ACTUAL_RUNNING_RE.test(e.name) && !NOT_RUNNING_RE.test(e.name))
    out.push(`"${e.name}" is running or sprinting — running belongs only in a dedicated Running programme.`);
  const conditioningListed = isConditioningListCategory(ctx.category) &&
    (isConditioningListExercise(e, ctx.category) || (priority && !(ctx.category === "CALORIE BURNING" && calorieBurningExcluded(e))));
  if (isConditioningListCategory(ctx.category) && !conditioningListed)
    out.push(`"${e.name}" is not on the SmartyGym conditioning exercise list — ${ctx.category} work uses only those 60 exercises.`);
  // The owner's list is authoritative for the movements it names: generic
  // name heuristics (core/stretch/skill/rack) never veto a listed dumbbell,
  // kettlebell or bodyweight movement. Barbell items stay subject to the
  // timed-format flow rule (no barbell setup inside a clock).
  const listedPortable = conditioningListed && !/\bbarbell\b/i.test(`${e.name} ${e.equipment ?? ""}`);
  const push = (v: string | null) => { if (v && !listedPortable) out.push(v); };
  // STRENGTH / MUSCLE BUILDING: the owner's list is authoritative the same way —
  // listed movements (pistol squat, plank, mountain climber, bear crawl...) are
  // never vetoed by generic name heuristics; format/flow rules still apply.
  const strengthListed = isLoadCategory(ctx.category) && (isStrengthBodyweightListExercise(e) || isStrengthEquipmentListExercise(e) || priority);
  if (!conditioningListed && !strengthListed) push(D.humanRealismViolation(e));
  if (!strengthListed) push(D.categoryExerciseViolation(e, ctx.category));
  if (ctx.category === "MICRO-WORKOUTS") push(D.microExerciseViolation(e));
  push(D.dynamicExerciseViolation(e, ctx.category, ctx.format));
  push(D.flowSpecialtyViolation(e, ctx.category, ctx.format));
  if (MOMENTUM_CATEGORIES.includes(ctx.category) && D.STATIC_HOLD_RE.test(e.name))
    out.push(`"${e.name}" is a static hold, which breaks the flow of a ${ctx.category} session.`);
  if (ctx.category === "MOBILITY & STABILITY" && isPassiveStretch(e.name))
    out.push(`"${e.name}" is a passive stretch — it belongs in the Cool Down, not ${ctx.category} main work.`);
  if (OVERCOMPLICATED_RE.test(e.name))
    out.push(`"${e.name}" is an overcomplicated variation — Smarty Gym uses simple, recognisable exercises.`);
  if ((ctx.category === "STRENGTH" || ctx.category === "MUSCLE BUILDING") && !strengthListed && STRENGTH_BAN_RE.test(e.name))
    out.push(`"${e.name}" is a plyometric or cardio drill — ${ctx.category} work is controlled loaded or bodyweight strength.`);
  if ((ctx.category === "CARDIO" || ctx.category === "CHALLENGE") && D.CORE_ISOLATION_RE.test(e.name))
    out.push(`"${e.name}" is isolated core work — ${ctx.category} work is rhythmic or full-body movement.`);
  if (ctx.level === "beginner" && (e.difficulty ?? "").toLowerCase() === "advanced")
    out.push(`"${e.name}" is advanced material, not for a Beginner session.`);
  // STRENGTH / MUSCLE BUILDING: ONLY the SmartyGym list (strength-vocabulary.ts).
  // Bodyweight workouts use pool A (bodyweight list); equipment / gym workouts
  // use pool B (gym machines + free weights) and never mix pool A moves in.
  if (isLoadCategory(ctx.category) && !ctx.libraryFill) {
    const bw = isBodyweightEquipment(e.equipment ?? "");
    // Equipment workouts keep the bodyweight list available beside the equipment list.
    if (bw) {
      if (!isStrengthBodyweightListExercise(e) && !priority)
        out.push(`"${e.name}" is not on the SmartyGym bodyweight Strength & Muscle Hypertrophy list — bodyweight ${ctx.category} work uses only those exercises.`);
    } else if (!isStrengthEquipmentListExercise(e) && !priority)
      out.push(`"${e.name}" is not on the SmartyGym equipment Strength & Muscle Hypertrophy list — equipment ${ctx.category} work uses only the gym-machine and free-weight exercises.`);
  }
  if (ctx.bodyweightOnly && !/body ?weight/i.test(e.equipment ?? ""))
    out.push(`"${e.name}" is not a bodyweight exercise.`);
  return out;
}

export const isLegalExercise = (e: RuleExercise, ctx: ExerciseRuleContext) => exerciseRuleBreaks(e, ctx).length === 0;

export const isStaticHold = (name: string) => D.STATIC_HOLD_RE.test(name);

/** Positions held still — static holds and passive stretches — are dosed in time. */
export const isTimedPosition = (name: string) => isStaticHold(name) || isPassiveStretch(name);

/**
 * Movements that cannot be honestly counted in reps — runs, sprints, rhythm
 * steps, ropes, carries, crawls — are dosed in time (Haris Falas, 2026-10-13).
 */
const TIME_BASED_MOVEMENT_RE = /\b(run|sprints?|high knees|butt kicks|jumping jacks?|jump rope|battling ropes?|ski step|quick feet|back and forth step|farmer'?s? (carry|walk)|farmers walk|bear crawl|crab walk|swing 360)\b/i;
export const isTimeBasedMovement = (name: string) => TIME_BASED_MOVEMENT_RE.test(name) && !/\blunge\b/i.test(name);
/** Anything dosed in time: holds, passive stretches and time-based movements. */
export const isTimeDosed = (name: string) => isTimedPosition(name) || isTimeBasedMovement(name);

/** A time-based movement written in reps ("12 reps Butt Kicks", "12 reps Farmer's Walk"). */
export function timedMovementDoseViolation(name: string, line: string): string | null {
  if (!isTimeBasedMovement(name)) return null;
  const dose = line.replace(/\brest\b[^.;,]*/gi, "");
  if (/\b\d+\s*(reps?|x)\b/i.test(dose) && !/\b\d+\s*(sec|secs|seconds|s|min|mins|minutes|m|km)\b/i.test(dose))
    return `"${name}" cannot be counted in reps; dose it in time.`;
  return null;
}

/** Holds (plank, wall sit, hollow …) and passive stretches must be dosed in time, never in reps. */
export function holdDoseViolation(name: string, line: string): string | null {
  if (!isTimedPosition(name)) return null;
  const dose = line.replace(/\brest\b[^.;,]*/gi, "");
  if (/\b\d+\s*(reps?|x)\b/i.test(dose) && !/\b\d+\s*(sec|s|min)\b/i.test(dose))
    return `"${name}" is a hold or stretch but is dosed in reps.`;
  return null;
}

/** Light categories are programmed in a few quality sets, never long set ladders. */
export const LIGHT_SET_CAP = 4;
export function doseRuleBreak(category: Category, line: string): string | null {
  if (category !== "RECOVERY" && category !== "MOBILITY & STABILITY") return null;
  const m = /\b(\d+)\s*sets?\b/i.exec(line);
  if (m && Number(m[1]) > LIGHT_SET_CAP) return `${category} is programmed in at most ${LIGHT_SET_CAP} sets per exercise.`;
  return null;
}

/** Words that make a "walk"/"run"/"march"/"bike" name something other than aerobic rhythm work. */
const NOT_RHYTHM_RE = /\b(glute bridge|bridge|farmers?|monster|sit|air bike|lunge|hands bike|split squat|crab|bear|duck)\b/i;
export const isCardioRhythm = (name: string) => D.CARDIO_RHYTHM_RE.test(name) && !NOT_RHYTHM_RE.test(name);

/** Travelling runs that cannot be done in a fixed-spot Tabata interval. */
export const TABATA_TRAVEL_RE = /^(run|wind sprints?|sprint|shuttle run)$/i;

/** Workout-level rules over the work rows (Main + Finisher). */
export function workoutRuleBreaks(
  work: RuleExercise[],
  main: RuleExercise[],
  ctx: { category: Category; format: Format; level: DifficultyLevel; libraryFill?: boolean },
  finisher: RuleExercise[] = work.slice(main.length),
): string[] {
  const out: string[] = [];
  const push = (v: string | null) => { if (v) out.push(v); };
  push(D.categoryFormatViolation(ctx.category, ctx.format));
  if (ctx.category === "CHALLENGE") push(D.challengeBalanceViolation(work, ctx.level));
  if (work.length) push(D.equipmentFamilyViolation(work, ctx.category, ctx.format));
  if (main.length) push(D.sequenceViolation(main, ctx.format));
  // Human flow (hard): station continuity in Main and Finisher, no new equipment in the Finisher.
  push(D.stationFlowViolation(main, ctx.format, "Main Workout"));
  push(D.stationFlowViolation(finisher, ctx.format, "Finisher"));
  push(D.finisherFlowViolation(main, finisher, ctx.format));
  // Strength / Muscle Building: equipment workouts use only pool B, bodyweight workouts only pool A.
  if (isLoadCategory(ctx.category) && work.length && !ctx.libraryFill) {
    const equipped = work.some((e) => !isBodyweightEquipment(e.equipment ?? ""));
    // Equipment workouts keep the bodyweight list available beside the equipment
    // list (same rule as exerciseRuleBreaks and the generator pool).
    const off = work.filter((e) =>
      equipped
        ? !(isStrengthEquipmentListExercise(e) || isPriorityExercise(e) || (isBodyweightEquipment(e.equipment ?? "") && isStrengthBodyweightListExercise(e)))
        : !(isStrengthBodyweightListExercise(e) || isPriorityExercise(e)),
    );
    const firstOff = off[0];
    if (firstOff) out.push(`"${firstOff.name}" is not on the SmartyGym ${equipped ? "equipment" : "bodyweight"} Strength & Muscle Hypertrophy list — this ${ctx.category} workout uses only those exercises.`);
  }
  // Strength / Muscle Building Finisher is complementary accessory work, never a second workout.
  if ((ctx.category === "STRENGTH" || ctx.category === "MUSCLE BUILDING") && finisher.length && finisher.length >= main.length)
    out.push(`The ${ctx.category} Finisher must be shorter than the Main Workout — it complements it, never repeats it.`);
  push(D.cardioDominanceViolation(main, ctx.category));
  // Tabata intervals are 20 sec on a fixed spot: travelling runs/sprints don't fit.
  if (ctx.format === "TABATA") {
    const travel = main.find((e) => TABATA_TRAVEL_RE.test(e.name.trim()));
    if (travel) out.push(`"${travel.name}" is a travelling run — TABATA intervals use on-the-spot movements (e.g. High Knees, Ski Step).`);
  }
  for (const [label, block] of [["Main Workout", main], ["Finisher", finisher]] as const) {
    if (!block.length) continue;
    if (ctx.category === "CARDIO" && block.filter((e) => !isCardioRhythm(e.name)).length > 1)
      out.push(`CARDIO ${label} must be rhythmic aerobic work (runs, jacks, high knees, skips, step-ups) — at most one strength-type move.`);
  }
  return out;
}

/** Activation is active mobility and stability: at most one passive stretch. */
export function activationRuleBreak(names: string[]): string | null {
  return names.filter(isPassiveStretch).length > 1
    ? "Activation is mostly passive stretching — it must be active mobility and stability work (one stretch at most)."
    : null;
}
