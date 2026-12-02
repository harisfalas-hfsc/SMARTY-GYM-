import type { AthleteContext } from "./prompt.server";
import { knownLimitations, type LimitationProfile } from "./limitations";
import { enforceWorkout, estimateWorkMinutes } from "./enforce.server";
import { validateWorkout } from "./validate.server";
import { classifyIssuesForFallback } from "@/lib/workout-validation";
import { buildPackWorkout, packCopy } from "./pack.server";
import { overusedExerciseIds } from "./exercise-usage";
import { memberQualityIssues } from "./member-quality";
import { crossSectionRepeats } from "./section-repeats";
import { parseCombinedFocus, combinationIssues } from "./muscle-spread";
import { parseWorkoutSteps } from "./parse-steps";
import { plainWorkoutHtml } from "./plain-lines";
import { complianceIssues, hardIssues, type ComplianceExercise } from "./smarty-compliance";
import { buildSessionPlan } from "./programming";
import { smartyCopy } from "./copy-bank.server";
import { dominantRegion, focusRegion, resolveLocation } from "./doctrine";

import {
  buildActivationPool,
  buildCooldownPool,
  filterPool,
  parseNoteExclusions,

  loadAllExercises,
  resolveCustomEquipment,
  type PoolExercise,
} from "./pool.server";

import {
  BANNED_NAME_WORDS,
  CATEGORY_FORMATS,
  starsToLevel,
  type Category,
  type EquipmentMode,
  type Format,
  type StrengthFocus,
} from "./spec";

// Smarty Coach runs 100% on the deterministic engine — no AI model, no credits.

export type GenerateInput = {
  category: Category;
  format?: Format | null;
  equipmentMode: EquipmentMode;
  customEquipment?: string[];
  customEquipmentRaw?: string;
  selectedEquipment: string[];
  stars: number;
  minutes: number;
  focus?: StrengthFocus | null;
  /** Specific muscle inside the focus (Strength / Muscle Building) — first priority. */
  muscle?: string | null;
  note?: string;
  location?: string;
  mood?: string;
  /** Library ids picked as favourites / dislikes in the training profile. */
  favoriteIds?: string[];
  dislikedIds?: string[];
  /** Library ids programmed in the athlete's last few sessions — used for variety. */
  recentIds?: string[];

  athlete?: AthleteContext;
  /** Member-built Strength / Muscle Building: owner's list first, library fill for thin muscles. */
  libraryFill?: boolean;
};

export type GeneratedWorkout = {
  name: string;
  description_html: string;
  main_workout: string;
  instructions_html: string;
  tips_html: string;
  warnings: string[];
  needs_review: boolean;
};

function durationLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h}h ${m}min` : `${h}h`;
}

export function pickFormat(category: Category, requested?: Format | null): Format {
  const allowed = CATEGORY_FORMATS[category];
  if (requested && allowed.includes(requested)) return requested;
  return allowed[Math.floor(Math.random() * allowed.length)]!;
}

const ROMAN_RE = /^(?:i{1,3}|iv|vi{0,3}|ix|xi{0,2})$/i;
const CODE_RE = /\b[A-Z]{2,4}[-\s]?\d+\b/;

export function isValidName(name: string, used: string[]): boolean {
  const trimmed = name.trim();
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length < 2 || words.length > 4) return false;
  if (/\d/.test(trimmed)) return false;
  if (CODE_RE.test(trimmed)) return false;
  if (words.some((w) => ROMAN_RE.test(w))) return false;
  const lower = trimmed.toLowerCase();
  if (BANNED_NAME_WORDS.some((w) => lower.includes(w))) return false;
  if (used.some((u) => u.toLowerCase() === lower)) return false;
  return true;
}


export async function generateWorkoutContent(
  supabase: Parameters<typeof loadAllExercises>[0],
  input: GenerateInput,
  usedNames: string[],
): Promise<GeneratedWorkout & { format: Format; pool: PoolExercise[]; duration: string }> {
  const level = starsToLevel(input.stars);
  const format = pickFormat(input.category, input.format ?? null);
  const all = await loadAllExercises(supabase);
  const customEquipment = input.customEquipmentRaw
    ? resolveCustomEquipment(all, input.customEquipmentRaw)
    : (input.customEquipment ?? []);
  const favoriteIds = input.favoriteIds ?? [];
  const dislikedIds = input.dislikedIds ?? [];
  const bannedTerms = input.note ? parseNoteExclusions(input.note) : [];
  // §18 — "Anywhere" is a real practicality filter (portable equipment only),
  // unless the athlete explicitly ticked fixed-station gym equipment.
  const location = resolveLocation(input.location ?? null, input.selectedEquipment);
  const limitations: LimitationProfile = {
    limitations: knownLimitations(input.athlete?.limitations ?? []),
    pregnancyStage: input.athlete?.pregnancy_stage ?? null,
    clearance: input.athlete?.limitation_clearance ?? false,
  };
  const pool = filterPool(all, {
    category: input.category,
    format,
    equipmentMode: input.equipmentMode,
    selectedEquipment: input.selectedEquipment,
    customEquipment,
    level,
    focus: input.focus ?? null,
    muscle: input.muscle ?? null,
    dislikedIds,
    favoriteIds,
    bannedTerms,
    location,
    age: input.athlete?.age ?? null,
    limitations,
    ...(input.libraryFill ? { libraryFill: true } : {}),
  });


  if (pool.length < 1) {
    throw new Error(
      limitations.limitations?.length
        ? "There aren't enough safe exercises for your injuries & limitations with this equipment, so no workout was forced. Try a Recovery or Mobility & Stability session, add equipment, or review your limitations in your Training Profile — and seek guidance from a qualified professional if you're unsure."
        : "Not enough exercises match those settings. Try different equipment.",
    );
  }

  const duration = durationLabel(input.minutes);

  const plan = buildSessionPlan({
    category: input.category,
    format,
    level,
    stars: input.stars,
    minutes: input.minutes,
    mood: input.mood ?? null,
    location: input.location ?? null,
    focus: input.focus ?? null,
    equipmentCount: Math.max(1, input.selectedEquipment.length),
  });

  // Activation and Cool Down get their own library-backed vocabulary so both
  // sections always carry real exercise links and show up in the player.
  // §21 — activation vocabulary is narrowed to the demand of the work that is
  // about to be programmed: the focus when one was chosen, otherwise the
  // dominant region of the approved session pool.
  // Fix 3 — activation must prepare what the Main Workout actually trains:
  // the focus region when one was chosen, otherwise the dominant body region /
  // movement pattern of the exercises this session may actually draw from.
  const focusReg = focusRegion(input.focus ?? null);
  const activationRegion = focusReg === "full" ? dominantRegion(pool) : focusReg;
  const activationPool = buildActivationPool(all, {
    selectedEquipment: input.selectedEquipment,
    dislikedIds,
    focus: input.focus ?? null,
    region: activationRegion,
    limitations,
  });


  const cooldownPool = buildCooldownPool(all, {
    selectedEquipment: input.selectedEquipment,
    dislikedIds,
    limitations,
  });
  const prepIds = [...activationPool.map((e) => e.id), ...cooldownPool.map((e) => e.id)];
  const seed = `${input.category}${input.minutes}${pool.length}`.length + Date.now() % 100000;

  const enforceOpts = {
    category: input.category,
    format,
    level,
    targetMinutes: input.minutes,
    activationPool,
    cooldownPool,
    seed,
    requireFinisher: Boolean(plan.finisher),
    finisherMin: Math.max(1, plan.finisherCount[0]),
    requireActivation: plan.activationCount > 0,
    requireCooldown: plan.cooldownCount > 0,
    mainMin: plan.mainCount[0],
  };


  const validateOpts = {
    library: all,
    pool,
    category: input.category,
    format,
    level,
    targetMinutes: input.minutes,
    equipmentMode: input.equipmentMode,
    selectedEquipment: input.selectedEquipment,
    customEquipment,
    focus: input.focus ?? null,
    dislikedIds,
    limitations,
    location,
    mood: input.mood ?? null,
    age: input.athlete?.age ?? null,



    prepIds,
    requireFinisher: Boolean(plan.finisher),
    finisherMin: Math.max(1, plan.finisherCount[0]),
    requireActivation: plan.activationCount > 0,
    requireCooldown: plan.cooldownCount > 0,
    mainMin: plan.mainCount[0],
    ...(input.libraryFill ? { libraryFill: true } : {}),
  };



  const fallbackName = () =>
    `${input.category.split(" ")[0]!.toLowerCase()} ${level} session`.replace(/\b\w/g, (c) =>
      c.toUpperCase(),
    );

  // ---- Deterministic engine: the only generation path -------------------------
  // Usage cap (exercise-usage.ts): read this category's Smarty Workouts; failure only skips the cap.
  let overusedIds: string[] = [];
  try {
    const { data: existing } = await (supabase as any).from("smarty_workouts").select("main_workout").eq("category", input.category);
    if (existing?.length) overusedIds = [...overusedExerciseIds(existing.map((r: { main_workout: string | null }) => r.main_workout ?? ""), pool.map((e) => e.id))];
  } catch {
    overusedIds = [];
  }
  // Final check (member-quality.ts): rebuild with another seed before the member sees a weak session.
  const equipmentExpected = input.equipmentMode !== "BODYWEIGHT" && pool.some((e) => !(e.equipment ?? "").toLowerCase().includes("body weight"));
  const buildOnce = (s: number) => buildPackWorkout(pool, all, {
    category: input.category,
    format,
    level,
    minutes: input.minutes,
    focus: input.focus ?? null,
    muscle: input.muscle ?? null,
    favoriteIds,
    activationPool,
    cooldownPool,
    seed: s,
    finisher: Boolean(plan.finisher),
    plan,
    overusedIds,
    equipmentExpected,
  });
  const qualityOf = (p: ReturnType<typeof buildOnce>) => [
    ...memberQualityIssues(p.main, { level: level === "all" ? "intermediate" : level, focus: input.focus ?? null, muscle: input.muscle ?? null, equipmentExpected, pool, minutesFitCount: p.fitCount }),
    ...crossSectionRepeats(p.html, (id, f) => all.find((e) => e.id === id)?.name ?? f, input.focus ?? null).map((r) => `"${r.name}" appears in both ${r.first} and ${r.again}.`),
  ];
  // Final full-rule gate (smarty-compliance.ts, the same check Admin uses): every
  // section must be complete and legal. Keep rebuilding with new seeds until a
  // candidate passes every hard rule; the best candidate is used only if none does.
  const libMap = new Map(all.map((e) => [e.id, e as ComplianceExercise]));
  const isMicro = input.category === "MICRO-WORKOUTS";
  const finalize = (p: ReturnType<typeof buildOnce>, s: number) => {
    const enforced = enforceWorkout(p.html, pool, { ...enforceOpts, seed: s });
    // Plain text (plain-lines.ts): dose, exercise, side, rest — no tempo or cues.
    const html = plainWorkoutHtml(enforced.html);
    const steps = parseWorkoutSteps(html);
    const rowsFor = (section: string) => steps.filter((step) => step.section === section)
      .map((step) => libMap.get(step.exerciseId)).filter((row): row is ComplianceExercise => Boolean(row));
    const combinedErrors = combinationIssues(input.focus, rowsFor("Main Workout"), rowsFor("Finisher"));
    const hard = hardIssues(
      complianceIssues(
        {
          id: "draft",
          name: p.name,
          category: input.category,
          format,
          difficulty_stars: input.stars,
          main_workout: html,
          duration_min: input.minutes,
          equipment: input.equipmentMode === "BODYWEIGHT" ? [] : input.selectedEquipment,
          focus: input.focus ?? null,
          ...(input.libraryFill ? { library_fill: true } : {}),
        },
        all as ComplianceExercise[],
        libMap,
      ),
    ).filter((i) => !(isMicro && /^(Activation|Cool Down) has fewer than/.test(i)));
    return { pack: p, enforced: { ...enforced, html }, hard: [...hard, ...combinedErrors], quality: qualityOf(p) };
  };
  const score = (c: ReturnType<typeof finalize>) => c.hard.length * 100 + c.quality.length;
  let best = finalize(buildOnce(seed), seed);
  for (let attempt = 1; attempt <= 24 && score(best) > 0; attempt++) {
    const s = seed + attempt * 101;
    const next = finalize(buildOnce(s), s);
    if (score(next) < score(best)) best = next;
  }
  const pack = best.pack;
  const issues = best.quality;
  const enforcedPack = best.enforced;
  // Missing or empty sections are never delivered, whoever asked for the workout.
  const structural = best.hard.filter((i) => /fewer than|Same exercise in two sections|Repeated exercise/.test(i));
  // Combined requests follow the same delivery rule as single focuses: every hard
  // rule (including the balance of both muscle groups) must pass; preference-level
  // quality notes only choose the best of the rebuilt candidates.
  if (parseCombinedFocus(input.focus).length && best.hard.length)
    throw new Error("We couldn't build a complete, balanced workout for both selected muscle groups with those settings. Try different equipment or a different duration. Nothing was saved.");
  if (structural.length)
    throw new Error("We couldn't build a complete session with every section for those settings, so nothing was saved. Try different equipment or a different duration.");

  const packValidation = validateWorkout(enforcedPack.html, validateOpts);
  const packSplit = classifyIssuesForFallback([
    ...enforcedPack.errors,
    ...packValidation.errors,
  ]);
  // Safety is never "adjusted": a workout that still carries an exercise the
  // member's limitations exclude is not delivered at all.
  const safetyFaults = packValidation.errors.filter((m) => /because of your .* limitation|conflicts with your injuries/i.test(m));
  if (safetyFaults.length)
    throw new Error(
      "We couldn't build a session that fully respects your injuries & limitations, so no workout was forced. Try a Recovery or Mobility & Stability session, or review your limitations in your Training Profile — and seek guidance from a qualified professional if you're unsure.",
    );
  // Coaching text comes from the real Smarty Workouts library (closest match
  // on category, difficulty, equipment mode and duration); the plain template
  // copy is the fallback when nothing matches.
  const copy =
    (await smartyCopy(supabase as never, {
      category: input.category,
      stars: input.stars,
      equipmentMode: input.equipmentMode,
      minutes: input.minutes,
      seed,
    })) ??
    packCopy({
      category: input.category,
      format,
      level,
      minutes: input.minutes,
      focus: input.focus ?? null,
    });
  const name = isValidName(pack.name, usedNames) ? pack.name : fallbackName();

  return {
    name,
    ...copy,
    main_workout: enforcedPack.html,
    warnings: [
      ...enforcedPack.warnings,
      ...packValidation.warnings,
      ...packSplit.soft,
      ...issues.map((i) => `Quality: ${i}`),
      ...packSplit.structural.map((issue) => `Adjustment: ${issue}`),
    ],
    needs_review: packSplit.structural.length > 0,
    format,
    pool,
    duration,
  };
}


export { estimateWorkMinutes };
