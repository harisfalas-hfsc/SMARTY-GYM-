// Muscle-group rules for Strength and Muscle Building (Coach Haris, 14 Oct 2026).
// 1. A specific muscle request (e.g. Legs → Quads) is the FIRST priority: only
//    exercises whose library target muscle is that muscle are legal.
// 2. Without one, a broad focus spreads over all its muscles: each available
//    muscle gets one exercise before any muscle gets a second (no three chest
//    moves in an Upper Push day, no squat-only Legs day).
// 3. Single-muscle focuses (Chest, Shoulders) allow many variations.
// Pure; used by the pool filter, pack builder, member final check and audit.

export type MuscleRowLike = { name: string; target_muscle?: string | null; body_part?: string | null };

import { strengthPriorityFineMuscle } from "./strength-priority";

const PULL_NAME = /rear delt|reverse fly|face pull|upright row|\brows?\b|pull/i;

/** Body region of a fine muscle: the level at which the library's tag is final. */
const REGION: Record<string, string> = {
  chest: "chest", lats: "back", "upper back": "back", traps: "back",
  shoulders: "shoulders", "rear delts": "shoulders",
  biceps: "arms", triceps: "arms", forearms: "arms",
  quads: "legs", hamstrings: "legs", glutes: "legs", adductors: "legs", calves: "legs",
  abs: "core", obliques: "core", "lower back": "core",
};

/**
 * Fine muscle of an exercise. The exercise library's own tag is the source of
 * truth for the body region (Haris, 16 Dec 2026): a coach list may only refine
 * the muscle inside the region the library names (squat: library glutes, coach
 * quads, both legs) and never moves an exercise to another region (a pullover
 * the library tags chest is chest, whatever a list says).
 */
export function fineMuscle(e: MuscleRowLike): string | null {
  const library = libraryFineMuscle(e);
  const coach = strengthPriorityFineMuscle(e);
  if (!coach) return library;
  if (library && REGION[library] !== REGION[coach]) return library;
  return coach;
}

/** Fine muscle from the library's target muscle alone. */
function libraryFineMuscle(e: MuscleRowLike): string | null {
  const m = (e.target_muscle ?? "").trim().toLowerCase();
  switch (m) {
    case "pectorals": case "serratus anterior": return "chest";
    case "delts": return PULL_NAME.test(e.name) ? "rear delts" : "shoulders";
    case "triceps": return "triceps";
    case "biceps": return "biceps";
    case "forearms": return "forearms";
    case "lats": return "lats";
    case "upper back": return "upper back";
    case "traps": case "levator scapulae": return "traps";
    case "quads": return "quads";
    case "hamstrings": return "hamstrings";
    case "glutes": case "abductors": return "glutes";
    case "adductors": return "adductors";
    case "calves": return "calves";
    case "abs": return "abs";
    case "obliques": return "obliques";
    case "hip flexors": return "abs";
    case "spine": return "lower back";
  }
  if (m) return null;
  const n = e.name.toLowerCase();
  if (/triceps|pushdown|skull/.test(n)) return "triceps";
  if (/\bcurl\b/.test(n) && !/leg curl/.test(n)) return "biceps";
  if (/shoulder press|overhead press|military|arnold|lateral raise|front raise/.test(n)) return "shoulders";
  if (/bench press|chest press|push[- ]?up|\bfly\b|flye/.test(n)) return "chest";
  if (/calf/.test(n)) return "calves";
  return null;
}

/** Muscle buckets a broad focus spreads over, mapping fine muscles into the request's own words. */
const SPREAD: Record<string, Record<string, string>> = {
  "LEGS": { quads: "quads", adductors: "quads", hamstrings: "hamstrings", glutes: "glutes", calves: "calves" },
  "LOWER BODY": { quads: "quads", adductors: "quads", hamstrings: "hamstrings", glutes: "glutes", calves: "calves" },
  "UPPER BODY": { chest: "chest", shoulders: "shoulders", triceps: "triceps", lats: "back", "upper back": "back", traps: "back", "rear delts": "back", biceps: "biceps" },
  "PUSH": { chest: "chest", shoulders: "shoulders", triceps: "triceps" },
  "PULL": { lats: "back", "upper back": "back", traps: "back", "rear delts": "back", biceps: "biceps", forearms: "biceps" },
  "ARMS": { biceps: "biceps", triceps: "triceps", forearms: "forearms" },
  // Rear-delt work is tagged shoulders in the library, so it is never Back.
  "BACK": { lats: "lats", "upper back": "upper back", traps: "traps" },
  "LOW PULL & UPPER PUSH": { hamstrings: "hamstrings", glutes: "glutes", chest: "chest", shoulders: "shoulders", triceps: "triceps" },
  "LOW PUSH & UPPER PULL": { quads: "quads", calves: "calves", lats: "back", "upper back": "back", traps: "back", "rear delts": "back", biceps: "biceps" },
  "FULL BODY": { quads: "legs (front)", adductors: "legs (front)", hamstrings: "legs (back)", glutes: "legs (back)", chest: "chest", shoulders: "shoulders", triceps: "arms", biceps: "arms", lats: "back", "upper back": "back", traps: "back", "rear delts": "back" },
};

/** Specific muscles a member/admin may pick inside each broad focus. */
export const SPECIFIC_MUSCLES: Record<string, { id: string; label: string }[]> = {
  "LEGS": [{ id: "quads", label: "Quads" }, { id: "hamstrings", label: "Hamstrings" }, { id: "glutes", label: "Glutes" }, { id: "calves", label: "Calves" }],
  "LOWER BODY": [{ id: "quads", label: "Quads" }, { id: "hamstrings", label: "Hamstrings" }, { id: "glutes", label: "Glutes" }, { id: "calves", label: "Calves" }],
  "UPPER BODY": [{ id: "chest", label: "Chest" }, { id: "back", label: "Back" }, { id: "shoulders", label: "Shoulders" }, { id: "biceps", label: "Biceps" }, { id: "triceps", label: "Triceps" }],
  "PUSH": [{ id: "chest", label: "Chest" }, { id: "shoulders", label: "Shoulders" }, { id: "triceps", label: "Triceps" }],
  "PULL": [{ id: "back", label: "Back" }, { id: "biceps", label: "Biceps" }],
  "ARMS": [{ id: "biceps", label: "Biceps" }, { id: "triceps", label: "Triceps" }, { id: "forearms", label: "Forearms" }],
  "BACK": [{ id: "lats", label: "Lats" }, { id: "upper back", label: "Upper back" }, { id: "traps", label: "Traps" }],
  "CORE & GLUTES": [{ id: "abs", label: "Abs" }, { id: "obliques", label: "Obliques" }, { id: "glutes", label: "Glutes" }],
};

const norm = (f?: string | null) => (f ?? "").trim().toUpperCase();

/** The bucket an exercise fills inside a focus (null = not part of the spread, e.g. core in Upper Body). */
export function muscleBucket(e: MuscleRowLike, focus?: string | null): string | null {
  return bucketOf(fineMuscle(e), focus);
}

/**
 * Does the exercise train this requested muscle? Haris's muscle first; the
 * library's own target muscle also counts (a Romanian deadlift is Haris's
 * hamstrings and the library's glutes, so it serves either request).
 */
export function trainsMuscle(e: MuscleRowLike, focus: string | null | undefined, muscle: string): boolean {
  return muscleBucket(e, focus) === muscle || bucketOf(libraryFineMuscle(e), focus) === muscle;
}

function bucketOf(fine: string | null, focus?: string | null): string | null {
  if (!fine) return null;
  const map = SPREAD[norm(focus)];
  if (map) return map[fine] ?? null;
  if (norm(focus) === "CORE & GLUTES") return fine === "abs" || fine === "obliques" || fine === "glutes" ? fine : null;
  return fine;
}

/** Is a specific-muscle request valid for this focus? */
export function validMuscle(focus?: string | null, muscle?: string | null): string | null {
  const m = (muscle ?? "").trim().toLowerCase();
  if (!m) return null;
  return SPECIFIC_MUSCLES[norm(focus)]?.some((x) => x.id === m) ? m : null;
}

/** Specific-muscle legality: an exercise belongs only when it trains that muscle. */
export function muscleRequestBreak(e: MuscleRowLike, focus?: string | null, muscle?: string | null): string | null {
  const m = validMuscle(focus, muscle);
  if (!m) return null;
  return trainsMuscle(e, focus, m) ? null : `"${e.name}" does not train the requested ${m}`;
}

/**
 * Spread gap of a broad focus: muscles that repeat while another available
 * muscle (one the legal pool can supply) has none. No gap when a specific
 * muscle was requested or the focus is a single muscle.
 */
export function muscleSpreadGap(main: MuscleRowLike[], pool: MuscleRowLike[], focus?: string | null, muscle?: string | null): { over: string[]; missing: string[] } {
  const none = { over: [], missing: [] };
  if (validMuscle(focus, muscle) || !SPREAD[norm(focus)]) return none;
  const got = main.map((e) => muscleBucket(e, focus)).filter((x): x is string => Boolean(x));
  if (got.length < 2) return none;
  const available = [...new Set(pool.map((e) => muscleBucket(e, focus)).filter((x): x is string => Boolean(x)))];
  const count = (b: string) => got.filter((x) => x === b).length;
  const missing = available.filter((b) => count(b) === 0);
  // Only demand a missing muscle while another one repeats (fewer slots than muscles is fine).
  const over = [...new Set(got)].filter((b) => count(b) > 1);
  if (!missing.length || !over.length) return none;
  return { over, missing };
}


/** Combinations persist in the existing focus field, so readers and audits retain the exact brief. */
export type MuscleSelection = { focus: string; muscle: string };
export const COMBINABLE_FOCUSES = ["CHEST", "BACK", "SHOULDERS", "ARMS", "LEGS", "CORE & GLUTES"];
export function combinedFocus(selections: MuscleSelection[]): string {
  return selections.map((s) => (s.muscle || s.focus).toUpperCase()).join(" + ");
}
export function parseCombinedFocus(focus?: string | null): MuscleSelection[] {
  if (!focus?.includes(" + ")) return [];
  const parts = focus.toUpperCase().split(" + ");
  if (parts.length !== 2) return [];
  const out: MuscleSelection[] = [];
  for (const part of parts) {
    if (COMBINABLE_FOCUSES.includes(part)) out.push({ focus: part, muscle: "" });
    else {
      const parent = COMBINABLE_FOCUSES.find((f) => SPECIFIC_MUSCLES[f]?.some((m) => m.id.toUpperCase() === part));
      if (!parent) return [];
      out.push({ focus: parent, muscle: part.toLowerCase() });
    }
  }
  return out;
}
export function matchesMuscleSelection(e: MuscleRowLike, s: MuscleSelection): boolean {
  if (s.muscle) return trainsMuscle(e, s.focus, s.muscle);
  return [fineMuscle(e), libraryFineMuscle(e)].some((fine) => {
    if (!fine) return false;
    if (s.focus === "CHEST") return fine === "chest";
    if (s.focus === "SHOULDERS") return fine === "shoulders" || fine === "rear delts";
    return Boolean(SPREAD[s.focus]?.[fine]) || (s.focus === "CORE & GLUTES" && ["abs", "obliques", "glutes", "lower back"].includes(fine));
  });
}
/**
 * Which of the selections an exercise counts toward: Haris's own muscle first,
 * then the library's target muscle; -1 when it trains neither.
 */
export function selectionIndexOf(e: MuscleRowLike, selections: MuscleSelection[]): number {
  const primary = selections.findIndex((s) => (s.muscle ? muscleBucket(e, s.focus) === s.muscle : false));
  return primary >= 0 ? primary : selections.findIndex((s) => matchesMuscleSelection(e, s));
}
/** Two selections share the existing count; neither receives a second workout. */
export function combinationIssues(focus: string | null | undefined, main: MuscleRowLike[], finisher: MuscleRowLike[]): string[] {
  const selections = parseCombinedFocus(focus);
  if (!selections.length) return focus?.includes(" + ") ? ["Invalid muscle combination."] : [];
  const out: string[] = [];
  for (const [label, rows] of [["Main Workout", main], ["Finisher", finisher]] as const) {
    if (!rows.length) continue;
    const counts = selections.map((_, i) => rows.filter((e) => selectionIndexOf(e, selections) === i).length);
    for (const e of rows) if (!selections.some((s) => matchesMuscleSelection(e, s))) out.push(`"${e.name}" is outside the requested muscle combination.`);
    if (counts.some((n) => n < Math.max(1, Math.floor(rows.length / 2))) || Math.abs((counts[0] ?? 0) - (counts[1] ?? 0)) > 1)
      out.push(`${label} must balance both selected muscle groups without extra exercises.`);
  }
  return out;
}
