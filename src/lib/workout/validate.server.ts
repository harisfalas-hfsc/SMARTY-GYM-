// Deterministic post-generation validator.
// Runs AFTER enforceWorkout and re-checks the finished HTML against the hard
// contract: real library ids, the exact equipment allowlist, banned exercises,
// section shape and dose hygiene. Nothing here trusts the model.
import { matchesSelectedEquipment, nameStem, type PoolExercise } from "./pool.server";
import { findTokens, isLibraryId, stripHtml } from "./tokens";
import { parseWorkoutSteps } from "./parse-steps";
import { crossSectionRepeats } from "./section-repeats";
import { activationDoseViolation } from "./prep-vocabulary";
import { limitationAdmits, limitationDecision, limitationExplanation, type LimitationProfile } from "./limitations";
import { doseRuleBreak, exerciseRuleBreaks, holdDoseViolation, workoutRuleBreaks } from "./rules";
import {
  estimateActivationMinutes,
  estimateCooldownMinutes,
  estimateSessionMinutes,
  estimateWorkMinutes,
} from "./enforce.server";
import {
  activationRelevanceViolation,
  ageSafetyViolation,
  challengeBalanceViolation,
  categoryAllowsFinisher,
  categoryExerciseViolation,
  cardioDominanceViolation,
  categoryFormatViolation,
  durationOverflowViolation,
  dynamicExerciseViolation,
  equipmentFamilyViolation,
  flowSpecialtyViolation,
  focusViolation,
  humanRealismViolation,
  locationEquipmentViolation,
  moodDoseViolation,
  sequenceViolation,

  microExerciseViolation,
  activationOverflowViolation,
  cooldownOverflowViolation,
  sessionOverflowViolation,
  sessionBudgetViolation,
} from "./doctrine";

import {
  minimumWorkMinutes,
  type Category,
  type DifficultyLevel,
  type EquipmentMode,
  type Format,
  type StrengthFocus,
} from "./spec";


export type ValidationResult = { errors: string[]; warnings: string[] };

export type ValidateOptions = {
  /** Full library, used to resolve ids the pool filter removed. */
  library: PoolExercise[];
  pool: PoolExercise[];
  category: Category;
  format: Format;
  level: DifficultyLevel;
  targetMinutes: number;
  equipmentMode: EquipmentMode;
  selectedEquipment: string[];
  customEquipment?: string[];
  /** Today's body-part focus — a hard legality gate on every work exercise. */
  focus?: StrengthFocus | null;
  dislikedIds?: string[];
  /** Where the athlete trains today — outdoors bans gym apparatus outright. */
  location?: string | null;
  /** Today's reported state — a low-energy day caps impact deterministically. */
  mood?: string | null;
  /** Athlete age — past 60 repeated impact is replaced, not just discouraged. */
  age?: number | null;
  /** Training Profile limitations — the safety layer, checked on EVERY exercise incl. prep. */
  limitations?: LimitationProfile;


  /** Ids allowed in 🔥 Activation / 🧘 Cool Down (prep vocabulary, bodyweight-first). */
  prepIds?: string[];
  /** Blueprint minimum for 💪 Main Workout. */
  mainMin?: number;
  /** Blueprint decision: does this duration / category carry a ⚡ Finisher? */
  requireFinisher?: boolean;
  /** Blueprint minimum for ⚡ Finisher lines. */
  finisherMin?: number;

  /** Blueprint decision: does this session carry 🔥 Activation / 🧘 Cool Down? */
  requireActivation?: boolean;
  requireCooldown?: boolean;
  /** Member-built Strength / Muscle Building: list first, library fill allowed (rules.ts). */
  libraryFill?: boolean;
};


export function validateWorkout(html: string, opts: ValidateOptions): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const poolIds = new Set(opts.pool.map((e) => e.id));
  const prepIds = new Set(opts.prepIds ?? []);
  const libraryById = new Map(opts.library.map((e) => [e.id, e]));
  const banned = new Set(opts.dislikedIds ?? []);
  const bannedStems = new Set(
    (opts.dislikedIds ?? [])
      .map((id) => libraryById.get(id))
      .filter(Boolean)
      .map((e) => nameStem(e!.name))
      .filter((s) => s.length > 3),
  );

  // 0. Category / format legality — the doctrine decides which formats a
  //    category may ever wear, regardless of what was requested upstream.
  const formatIssue = categoryFormatViolation(opts.category, opts.format);
  if (formatIssue) errors.push(formatIssue);

  const tokens = findTokens(html);
  if (!tokens.length) {
    errors.push("The workout contains no library exercises.");
    return { errors, warnings };
  }



  // 1. Every token must be a real library id that survived the session filter.
  for (const token of tokens) {
    if (!isLibraryId(token.id) || !libraryById.has(token.id)) {
      errors.push(`Exercise "${token.name || token.id}" is not in the library.`);
      continue;
    }
    const row = libraryById.get(token.id)!;
    if (row.name.toLowerCase().trim() !== token.name.toLowerCase().trim()) {
      warnings.push(`Exercise name for ${token.id} did not match the library entry.`);
    }
    // 0a. Safety first — injuries & limitations apply to every section.
    if (opts.limitations && !limitationAdmits(row, opts.limitations, { allowRestricted: true }))
      errors.push(limitationExplanation(row.name, limitationDecision(row, opts.limitations)) ?? `"${row.name}" conflicts with your injuries & limitations.`);
    // Prep vocabulary (Activation / Cool Down) is bodyweight-first and lives
    // outside the session pool on purpose — it only has to be a legal prep id.
    const isPrep = prepIds.has(token.id);
    if (!isPrep) {
      if (!poolIds.has(token.id)) {
        errors.push(`"${row.name}" is outside the approved pool for this session.`);
      }
      // 2. Equipment allowlist — checked against the library row, not the text.
      if (!matchesSelectedEquipment(row, opts.selectedEquipment, opts.customEquipment ?? [])) {
        errors.push(`"${row.name}" needs ${row.equipment ?? "unlisted"} equipment, which is not available.`);
      }
      if (
        opts.equipmentMode === "BODYWEIGHT" &&
        !(row.equipment ?? "").toLowerCase().includes("body weight")
      ) {
        errors.push(`"${row.name}" is not a bodyweight exercise.`);
      }
      // 2a. ONE rule engine (rules.ts) — realism, category vocabulary,
      //     micro, dynamic format, flow, static holds, level.
      for (const v of exerciseRuleBreaks(row, { category: opts.category, format: opts.format, level: opts.level, ...(opts.libraryFill ? { libraryFill: true } : {}) })) errors.push(v);
      const loc = locationEquipmentViolation(row, opts.location ?? null);
      if (loc) errors.push(loc);
      // 2d. Focus legality — a focus is a hard gate, not a preference.
      if (opts.focus) {
        const fv = focusViolation(row, opts.focus);
        if (fv) errors.push(`"${row.name}" does not train the ${opts.focus} focus.`);
      }

    }

    // 3. Disliked exercises and their close variations.
    if (banned.has(row.id) || bannedStems.has(nameStem(row.name))) {
      errors.push(`"${row.name}" is on the athlete's excluded list.`);
    }
  }

  // 4. Section shape and dose hygiene.
  const steps = parseWorkoutSteps(html);
  const main = steps.filter((s) => s.section === "Main Workout");
  const finisher = steps.filter((s) => s.section === "Finisher");
  const activation = steps.filter((s) => s.section === "Activation" || s.section === "Warm-up");
  const cooldown = steps.filter((s) => s.section === "Cool-down");
  // The blueprint is authoritative: a Finisher only when it asks for one.
  const requiresFinisher = categoryAllowsFinisher(opts.category) && opts.requireFinisher === true;
  if (!categoryAllowsFinisher(opts.category) && finisher.length) {
    errors.push(`${opts.category} sessions never carry a Finisher.`);
  } else if (opts.requireFinisher === false && finisher.length) {
    errors.push("This session's blueprint has no Finisher, but one was written.");
  }
  for (const step of activation) {
    const v = activationDoseViolation(step.name, step.prescription);
    if (v) errors.push(v);
  }

  const wantsActivation = opts.requireActivation ?? opts.category !== "MICRO-WORKOUTS";
  const wantsCooldown = opts.requireCooldown ?? opts.category !== "MICRO-WORKOUTS";
  const mainMin = opts.mainMin ?? 4;

  if (main.length < mainMin) {
    if (main.length < Math.min(3, mainMin)) errors.push(`Main Workout has only ${main.length} exercises.`);
    else warnings.push(`Main Workout is below the ${mainMin}-exercise target.`);
  }
  if (requiresFinisher && finisher.length < (opts.finisherMin ?? 3)) {
    if (!finisher.length) errors.push("Finisher section is missing.");
    else warnings.push(`Finisher has only ${finisher.length} exercises.`);
  }

  if (wantsActivation && activation.length < 3) {
    warnings.push(`Activation has only ${activation.length} playable drills.`);
  }
  if (wantsCooldown && cooldown.length < 3) {
    warnings.push(`Cool Down has only ${cooldown.length} playable stretches.`);
  }


  for (const step of [...main, ...finisher]) {
    if (!/\d/.test(step.prescription)) {
      errors.push(`"${step.name}" has no prescribed dose.`);
    }
    const hd = holdDoseViolation(step.name, step.prescription);
    if (hd) errors.push(hd);
    const dr = doseRuleBreak(opts.category, step.prescription);
    if (dr) errors.push(dr);
  }

  // 4b. The same exercise (or its variant) never appears in two sections.
  for (const r of crossSectionRepeats(html, (id, f) => libraryById.get(id)?.name ?? f, opts.focus ?? null))
    errors.push(`"${r.name}" appears in both ${r.first} and ${r.again}.`);

  // 4c. No duplicate as a workaround (Haris Falas, 2026-11-08): an exercise is
  //     listed once per section; when the priority pool runs out the session fails.
  for (const [label, block] of [["Main Workout", main], ["Finisher", finisher]] as const) {
    const seen = new Set<string>();
    for (const s of block) {
      if (seen.has(s.exerciseId)) errors.push(`"${libraryById.get(s.exerciseId)?.name ?? s.name}" is listed twice in the ${label}.`);
      seen.add(s.exerciseId);
    }
  }

  // 5. Repetition guard — a session should not recycle the same two movements.
  const workIds = [...main, ...finisher].map((s) => s.exerciseId);
  const unique = new Set(workIds).size;
  if (workIds.length >= 6 && unique < Math.ceil(workIds.length * 0.5)) {
    warnings.push("The session repeats the same exercises too often.");
  }

  // 6. Soft tissue section must stay token-free.
  const softTissue = html.split("🔥")[0] ?? "";
  if (findTokens(softTissue).length && stripHtml(softTissue).length) {
    warnings.push("Soft Tissue Preparation contained exercise links.");
  }

  // 6b. Activation must prepare the actual demand of the Main Workout.
  const rowsOf = (ids: string[]) =>
    ids.map((id) => libraryById.get(id)).filter(Boolean) as PoolExercise[];
  if (activation.length && main.length) {
    const relevance = activationRelevanceViolation(
      rowsOf(activation.map((s) => s.exerciseId)),
      rowsOf(main.map((s) => s.exerciseId)),
    );

    if (relevance) errors.push(relevance);
  }

  // 6c. Equipment families — the athlete must never assemble a gym mid-session.
  const workRows = rowsOf([...main, ...finisher].map((s) => s.exerciseId));
  if (workRows.length) {
    // 6c-6e. Workout-level rules (Challenge balance, equipment families,
    //        sequencing, Cardio dominance) — the one rule engine.
    for (const v of workoutRuleBreaks(workRows, rowsOf(main.map((s) => s.exerciseId)), { category: opts.category, format: opts.format, level: opts.level, ...(opts.libraryFill ? { libraryFill: true } : {}) }, rowsOf(finisher.map((s) => s.exerciseId))).filter((v) => v !== categoryFormatViolation(opts.category, opts.format))) errors.push(v);
    // 6f. Mood and biometrics change the DOSE, and the change is verified here
    //     rather than merely requested in the prompt.
    const mainRows = rowsOf([...main, ...finisher].map((s) => s.exerciseId));
    const moodIssue = moodDoseViolation(opts.mood ?? null, mainRows);
    if (moodIssue) errors.push(moodIssue);
    const ageIssue = ageSafetyViolation(opts.age ?? null, mainRows);
    if (ageIssue) errors.push(ageIssue);
  }



  // 7. Duration integrity — the advertised duration is TRAINING time
  //    (Main + Finisher). Activation and cool down are bounded allowances on
  //    top of it, and the whole session keeps a generous sanity ceiling.
  const workMinutes = estimateWorkMinutes(html);
  const floor = minimumWorkMinutes(opts.level, opts.category, opts.format);
  if (opts.targetMinutes >= floor && workMinutes + 8 < opts.targetMinutes) {
    warnings.push(
      `Prescribed work (~${workMinutes} min) is short of the advertised ${opts.targetMinutes} min.`,
    );
  }
  const overflow = durationOverflowViolation(workMinutes, opts.targetMinutes);
  if (overflow) errors.push(overflow);
  const activationOverflow = activationOverflowViolation(
    estimateActivationMinutes(html),
    opts.targetMinutes,
  );
  if (activationOverflow) errors.push(activationOverflow);
  const cooldownOverflow = cooldownOverflowViolation(
    estimateCooldownMinutes(html),
    opts.targetMinutes,
  );
  if (cooldownOverflow) errors.push(cooldownOverflow);
  const sessionMinutes = estimateSessionMinutes(html);
  const sessionOverflow = sessionOverflowViolation(sessionMinutes, opts.targetMinutes);
  if (sessionOverflow) errors.push(sessionOverflow);
  const budget = sessionBudgetViolation(sessionMinutes, workMinutes, opts.targetMinutes);
  if (budget) errors.push(budget);




  return { errors, warnings };
}
