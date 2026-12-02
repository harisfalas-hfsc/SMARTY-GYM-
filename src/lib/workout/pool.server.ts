import { muscleRequestBreak } from "./muscle-spread";
import { mergeLibraryFill } from "./library-fill";
import { isStrengthBodyweightListExercise, isStrengthEquipmentListExercise } from "./strength-vocabulary";
import { knownLimitations, limitationAdmits, limitationDecision, type LimitationProfile } from "./limitations";
import { prepAllowed } from "./prep-vocabulary";
import { orderedPriority } from "./priority";
import { priorityIds } from "./priority";
import { isCardioRhythm, isLegalExercise, isPassiveStretch, TABATA_TRAVEL_RE } from "./rules";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Category, DifficultyLevel, EquipmentMode, Format, StrengthFocus } from "./spec";
import {
  focusRegion,
  locationEquipmentViolation,

  focusViolation,
  regionOf,
  HIGH_FATIGUE_CONDITIONING_RE,
  HIGH_IMPACT_RE,
  HOME_APPARATUS_RE,
  STRETCH_RE,
  type BodyRegion,
} from "./doctrine";

// STRETCH_RE stays exported from here for existing importers (enforcement).
export { STRETCH_RE };



export type PoolExercise = {
  id: string;
  name: string;
  body_part: string | null;
  target_muscle: string | null;
  secondary_muscles: string[] | null;
  equipment: string | null;
  category: string | null;
  difficulty: string | null;
  smarty_tags?: string[] | null;
  movement_pattern: string | null;
  body_region: string | null;
  gif_path: string | null;
};

const SELECT =
  "id,name,body_part,target_muscle,secondary_muscles,equipment,category,difficulty,movement_pattern,body_region,gif_path,smarty_tags";

/** Loads the whole exercises table, paginated 1000 rows at a time. */
export async function loadAllExercises(supabase: SupabaseClient): Promise<PoolExercise[]> {
  const rows: PoolExercise[] = [];
  for (let page = 0; page < 10; page++) {
    const from = page * 1000;
    const { data, error } = await supabase
      .from("exercises")
      .select(SELECT)
      .eq("is_active", true)
      // Never hand the engine an exercise without a GIF or instructions.
      .not("gif_path", "is", null)
      .neq("gif_path", "")
      .not("instructions", "is", null)
      .order("id", { ascending: true })
      .range(from, from + 999);
    if (error) throw new Error(error.message);
    const batch = (data ?? []) as unknown as PoolExercise[];
    rows.push(...batch);
    if (batch.length < 1000) break;
  }
  return rows;
}

const text = (e: PoolExercise) =>
  `${e.name} ${e.target_muscle ?? ""} ${e.body_part ?? ""} ${e.category ?? ""} ${e.equipment ?? ""}`.toLowerCase();

// All category vocabulary bans, focus legality, static-hold and home-apparatus
// rules live in ./doctrine so the pool filter, the enforcement pass, the
// validator and the tests read one definition. Nothing is duplicated here.


export type PoolFilter = {
  category: Category;
  equipmentMode: EquipmentMode;
  /** Today's format — needed for the dynamic-format equipment doctrine. */
  format?: Format | null;


  selectedEquipment: string[];
  customEquipment?: string[];
  level: DifficultyLevel;
  focus?: StrengthFocus | null;
  /** Specific muscle inside the focus — only exercises training it stay legal. */
  muscle?: string | null;
  /** Library ids the athlete banned — removed before the model sees anything. */
  dislikedIds?: string[];
  /** Library ids the athlete loves — kept in the sample and surfaced to the model. */
  favoriteIds?: string[];
  /** Free-text movements the athlete asked to avoid in today's note. */
  bannedTerms?: string[];
  /** Where the athlete trains today — filters impractical apparatus / impact. */
  location?: string | null;
  /** Athlete age — past 70 impact work leaves the vocabulary entirely. */
  age?: number | null;
  /** Training Profile injuries & limitations — safety layer (BLOCKED / RESTRICTED / ALLOWED). */
  limitations?: LimitationProfile;
  /** Member-built Strength / Muscle Building: list first, then library fill for thin muscles (library-fill.ts). */
  libraryFill?: boolean;
};

const NOTE_STOPWORDS = new Set([
  "the","a","an","any","my","me","to","do","doing","today","please","really","much","some",
  "and","or","of","for","with","that","this","them","it","at","all","too","very","exercise",
  "exercises","movement","movements","work","workout","today's","want","like","likes","dislike",
  "dislikes","prefer","more","less","not","no","dont","don","t",
]);

/**
 * Pulls the movements an athlete asked to avoid out of their free-text note
 * ("no burpees", "avoid bicep curls", "without jumping") so the engine can
 * remove them from the vocabulary instead of hoping the model complies.
 */
export function parseNoteExclusions(note: string): string[] {
  const terms: string[] = [];
  const re =
    /\b(?:no|not|avoid|without|skip|hate|hates|exclude|except)\b\s+([a-z\s-]{3,40})|\b(?:i\s+)?(?:don'?t|do not|dont)\s+(?:like|want|do)\s+([a-z\s-]{3,40})/gi;
  for (const m of note.toLowerCase().matchAll(re)) {
    const phrase = (m[1] ?? m[2] ?? "")
      .split(/\b(?:but|and then|because|please|,|\.|;)\b/)[0]!
      .trim();
    for (const word of phrase.split(/\s+/).slice(0, 3)) {
      const w = word.replace(/[^a-z-]/g, "");
      if (w.length > 3 && !NOTE_STOPWORDS.has(w)) terms.push(w.replace(/s$/, ""));
    }
  }
  return [...new Set(terms)].slice(0, 12);
}



/** Apparatus and impact that do not exist in a living room or hotel room. */
const SMALL_SPACE_BAN_RE =
  /\b(sled|treadmill|elliptical|stepmill|ergometer|rowing machine|skierg|stationary bike|smith|leverage|cable|machine|rope climb|prowler|tire|sprint|shuttle run|running)\b/i;

const HOTEL_BAN_RE =
  /\b(jump|jumping|plyo|box jump|burpee|hop|bound|slam|sprint|clean|snatch|jerk|drop)\b/i;

const OUTDOOR_BAN_RE =
  /\b(machine|cable|smith|leverage|treadmill|elliptical|stepmill|ergometer|rowing machine|skierg|stationary bike|lat pulldown|pec deck|leg press|leg extension|leg curl machine)\b/i;

/**
 * Keeps only what the athlete can realistically do at today's location.
 * HARD filter: forbidden apparatus is never restored to reach an exercise
 * count — a smaller legal pool is always preferred to an illegal one.
 * "Anywhere" is a real constraint, not a blank cheque: it means a session the
 * athlete can run wherever they are, so fixed gym stations are removed too.
 */
export function filterByLocation(pool: PoolExercise[], location?: string | null): PoolExercise[] {
  const l = (location ?? "").toLowerCase();
  if (l === "home") return pool.filter((e) => !SMALL_SPACE_BAN_RE.test(text(e)));
  if (l === "hotel")
    return pool.filter((e) => !SMALL_SPACE_BAN_RE.test(text(e)) && !HOTEL_BAN_RE.test(text(e)));
  if (l === "outdoors")
    return pool.filter(
      (e) => !OUTDOOR_BAN_RE.test(text(e)) && !locationEquipmentViolation(e, "outdoors"),
    );
  if (l === "anywhere")
    return pool.filter(
      (e) => !OUTDOOR_BAN_RE.test(text(e)) && !locationEquipmentViolation(e, "anywhere"),
    );

  return pool;
}



const isBodyweight = (e: PoolExercise) => (e.equipment ?? "").toLowerCase().includes("body weight");

const EQUIPMENT_LABELS: Record<string, string[]> = {
  bodyweight: ["body weight"],
  dumbbells: ["dumbbell"],
  kettlebells: ["kettlebell"],
  barbell: ["barbell", "ez barbell", "olympic barbell", "trap bar"],
  bands: ["band", "resistance band"],
  trx: [],
  machines: [
    "cable",
    "leverage machine",
    "smith machine",
    "elliptical machine",
    "skierg machine",
    "sled machine",
    "stationary bike",
    "stepmill machine",
    "upper body ergometer",
  ],
};

/** Requires every apparatus named by the library row to be explicitly selected. */
export function matchesSelectedEquipment(
  e: PoolExercise,
  selected: string[],
  custom: string[] = [],
): boolean {
  if (selected.includes("fullgym")) return true;
  const equipment = (e.equipment ?? "").toLowerCase().trim();
  if (!equipment) return false;
  const known = selected.some((id) =>
    (EQUIPMENT_LABELS[id] ?? []).some(
      (label) => equipment === label || equipment.startsWith(`${label} (`),
    ),
  );
  if (known) return true;
  // TRX / suspension work is catalogued by name ("suspended row"), not equipment.
  if (selected.includes("trx") && /\b(suspended|suspension|trx)\b/i.test(e.name)) return true;
  // "Other" free-text: only honoured when the library actually has that apparatus.
  if (selected.includes("other") && custom.length) {
    return custom.some(
      (term) => term.length > 2 && (equipment.includes(term) || term.includes(equipment)),
    );
  }
  return false;
}

/** Keeps only the free-text apparatus that really exists in the exercise library. */
export function resolveCustomEquipment(all: PoolExercise[], raw: string): string[] {
  const terms = raw
    .toLowerCase()
    .split(/[,;\n]/)
    .map((t) => t.trim())
    .filter((t) => t.length > 2);
  if (!terms.length) return [];
  const labels = new Set(all.map((e) => (e.equipment ?? "").toLowerCase().trim()).filter(Boolean));
  return terms.filter((t) => [...labels].some((l) => l.includes(t) || t.includes(l)));
}

/**
 * Applies the documented filter order: category ban -> equipment -> difficulty
 * -> guardrails. The result is the only vocabulary the model ever sees.
 */
export function filterPool(all: PoolExercise[], f: PoolFilter): PoolExercise[] {
  const load = f.category === "STRENGTH" || f.category === "MUSCLE BUILDING";
  const listed = filterPoolWith(all, f, false);
  if (!f.libraryFill || !load) return listed;
  return mergeLibraryFill(listed, filterPoolWith(all, f, true), f.focus ?? null, f.muscle ?? null, undefined, f.equipmentMode !== "BODYWEIGHT", f.level === "advanced");
}

function filterPoolWith(all: PoolExercise[], f: PoolFilter, wide: boolean): PoolExercise[] {
  const fill = wide ? { libraryFill: true } : {};
  let pool = all.slice();

  // 0. HUMAN REALISM — before anything else. Circus gymnastics, levers,
  //    Turkish get-ups, pistol squats and technical Olympic lifting are never
  //    handed to a normal adult client, in any category or format.
  // ONE rule engine (rules.ts): realism, category vocabulary, micro, dynamic
  // format, flow and static-hold rules are all decided there.
  pool = pool.filter((e) => isLegalExercise(e, { category: f.category, format: f.format ?? "REPS & SETS", ...fill }));
  if (f.format === "TABATA") pool = pool.filter((e) => !TABATA_TRAVEL_RE.test(e.name.trim()));

  // 1. Category vocabulary legality (doctrine §3/§7/§8/§14) — one definition,
  //    applied before anything else.

  // MICRO WORKOUT: hard equipment-free rule. Bodyweight and everyday indoor
  // environment only (floor, wall, chair, desk, sofa) — never training
  // apparatus. The athlete's normal equipment preferences do not apply here.
  const isMicro = f.category === "MICRO-WORKOUTS";
  if (isMicro) pool = pool.filter((e) => isBodyweight(e));


  // 2. Exact equipment allowlist. Never widen a user's choices to all equipment.
  // PILATES: the 50-exercise SmartyGym Pilates list is all mat/bodyweight work,
  // so it is never removed by the athlete's equipment selection.
  if (!isMicro && f.category !== "PILATES") {
    // Choosing equipment never takes bodyweight away: bodyweight moves stay
    // available beside the chosen equipment in every category. Only
    // "Bodyweight" alone means zero equipment.
    const keepBodyweight = true;
    pool = pool.filter((e) =>
      matchesSelectedEquipment(e, f.selectedEquipment, f.customEquipment ?? []) ||
      (keepBodyweight && isBodyweight(e)),
    );
    const load = f.category === "STRENGTH" || f.category === "MUSCLE BUILDING";
    if (f.equipmentMode === "BODYWEIGHT")
      pool = pool.filter((e) => isBodyweight(e) && (load ? wide || isStrengthBodyweightListExercise(e) : !HOME_APPARATUS_RE.test(text(e))));
    // STRENGTH / MUSCLE BUILDING with equipment: only the SmartyGym gym-machine + free-weight list.
    else if (load && !wide)
      pool = pool.filter((e) => isStrengthEquipmentListExercise(e) || (isBodyweight(e) && isStrengthBodyweightListExercise(e)));
  }

  // 2b. CATEGORY + FORMAT equipment legality (doctrine §10-§13, §24). Selected
  //     equipment is not enough: a dynamic conditioning format may never carry
  //     barbell, rack, bench, cable, Smith or selectorized machine work.

  // 2c. Flow doctrine — no balance tools or isolation machines in
  //     continuous-flow categories or clock-driven formats.


  // 3. Difficulty (§16). The requested tier is programmed as-is. A thin tier is
  //    only ever filled from EASIER material: Beginner never inherits Advanced
  //    or Intermediate movements, Intermediate may borrow Beginner variations
  //    and Advanced may borrow Intermediate ones. Difficulty is expressed as
  //    variation complexity, volume and loading — never as harder vocabulary
  //    handed to an athlete who did not ask for it.
  // Master engine §4/§24: difficulty is PRESCRIPTION (load, reps, sets, rest,
  // tempo, density) — never different vocabulary. Every level draws from the
  // same fundamental exercises; only a Beginner is kept away from rows the
  // library itself marks as advanced skill material.
  if (f.level === "beginner") {
    const safe = pool.filter((e) => isLegalExercise(e, { category: f.category, format: f.format ?? "REPS & SETS", level: "beginner", ...fill }));
    if (safe.length >= 3) pool = safe;
  }

  // 3b. CARDIO stays aerobic (§4). High-fatigue conditioning vocabulary is
  //     legal but never dominant: the pool keeps a small minority of it so the
  //     session is built from repeatable aerobic work.
  if (f.category === "CARDIO") {
    const hot = pool.filter((e) => HIGH_FATIGUE_CONDITIONING_RE.test(e.name));
    const rest = pool.filter((e) => !HIGH_FATIGUE_CONDITIONING_RE.test(e.name));
    if (rest.length >= 12)
      pool = [...rest, ...hot.slice(0, Math.max(1, Math.ceil(rest.length * 0.05)))];
    // The block must be mostly rhythmic aerobic work (rules.ts) — keep the pool that way.
    const rhythm = pool.filter((e) => isCardioRhythm(e.name));
    if (rhythm.length >= 6) pool = [...rhythm, ...pool.filter((e) => !isCardioRhythm(e.name)).slice(0, Math.floor(rhythm.length / 2))];
  }

  // 4. Static-hold guardrail for momentum / conditioning categories.
  //    (decided by the rule engine in the first filter above)

  // 4b. CHALLENGE vocabulary preference — when the library carries Smarty
  //     tags, a challenge is built from challenge/hiit/cardio-tagged material
  //     whenever enough of it survives the filters above.
  if (f.category === "CHALLENGE") {
    const tagged = pool.filter((e) =>
      (e.smarty_tags ?? []).some((t) => ["challenge", "hiit", "cardio"].includes(t)),
    );
    // Tags narrow the vocabulary but never remove the coach's priority movements (priority.ts).
    if (tagged.length >= 12) {
      const prio = new Set(orderedPriority(pool).map((e) => e.id));
      pool = pool.filter((e) => prio.has(e.id) || tagged.includes(e));
    }
  }

  // 5. Body focus (§15) — a HARD filter for EVERY category that carries one.
  //    A focus is never widened because fewer than N exercises survive.
  if (f.focus) {
    pool = pool.filter((e) => !focusViolation(e, f.focus!));
    // 5b. A specific muscle request is the first priority (Coach Haris, 14 Oct 2026).
    if (f.muscle) pool = pool.filter((e) => !muscleRequestBreak(e, f.focus, f.muscle));
  }



  // 6. Hard ban: exercises the athlete picked as dislikes, plus their variations.
  if (f.dislikedIds?.length) {
    const banned = new Set(f.dislikedIds);
    const stems = new Set(
      all.filter((e) => banned.has(e.id)).map((e) => nameStem(e.name)).filter((s) => s.length > 3),
    );
    pool = pool.filter((e) => !banned.has(e.id) && !stems.has(nameStem(e.name)));
  }

  // 6b. Location practicality — no machines in a hotel room, no jumping upstairs.
  pool = filterByLocation(pool, f.location);

  // 6c. Biometrics — past 70 impact work leaves the vocabulary entirely rather
  //     than relying on the model to avoid it.
  if (typeof f.age === "number" && f.age >= 70) {
    const impactFree = pool.filter((e) => !HIGH_IMPACT_RE.test(e.name));
    if (impactFree.length >= 12) pool = impactFree;
  }

  // 6d. Injuries & limitations (Training Profile) — hard exclusion.
  //     Safety ranks above every preference: BLOCKED never enters; RESTRICTED
  //     stays out while enough fully-allowed alternatives exist (medical
  //     restrictions need reported clinician clearance); the coach's listed
  //     alternatives for the limitation are offered first. Priority scoring
  //     only ever sees what survives here.
  if (knownLimitations(f.limitations?.limitations).length) {
    const lp = f.limitations!;
    const allowed = pool.filter((e) => limitationAdmits(e, lp));
    pool = allowed.length >= 8 ? allowed : pool.filter((e) => limitationAdmits(e, lp, { allowRestricted: true }));
    const pref = (e: PoolExercise) => (limitationDecision(e, lp).preferred ? 0 : 1);
    pool = pool.map((e, i) => [e, i] as const).sort((a, b) => pref(a[0]) - pref(b[0]) || a[1] - b[1]).map(([e]) => e);
  }

  // 7. Hard ban from today's note ("no burpees", "avoid bicep curls").
  if (f.bannedTerms?.length) {
    pool = pool.filter((e) => !f.bannedTerms!.some((t) => text(e).includes(t)));
  }





  return pool;
}

/** "barbell full squat" -> "squat": the last two words carry the movement. */
export function nameStem(name: string): string {
  const words = name.toLowerCase().replace(/[^a-z\s-]/g, "").split(/\s+/).filter(Boolean);
  return words.slice(-2).join(" ");
}

// ---------------------------------------------------------------------------
// Preparation pools — Activation and Cool Down always come from the library so
// every section is playable (each line carries an {{exercise:}} token).
// ---------------------------------------------------------------------------

/** Movement-prep vocabulary: dynamic mobility, activation and patterning. */
export const ACTIVATION_OK_RE =
  /\b(bridge|bird dog|dead bug|clamshell|circle|circles|leg swing|swing leg|march|walkout|inchworm|cat|scapular|wall slide|pull-?apart|hip opener|ankle|good morning|dynamic|rotation|twist|reach|crawl|glute|abduction|adduction|shoulder|hip|thoracic|lunge|squat|push-?up|stretch|mobility|activation|band)\b/i;

/** Never movement prep — load, impact, skill or maximal strength. */
export const PREP_BAN_RE =
  /\b(barbell|dumbbell|kettlebell|machine|cable|smith|ez[\s-]?bar|olympic|sled|weighted|leverage|trap bar|hammer|deadlift|bench press|back squat|front squat|overhead press|push press|clean|snatch|jerk|thruster|push-?up|pushup|pull-?up|chin-?up|muscle-?up|burpee|box jump|jump|jumping|sprint|dip|plyo|planche|nordic|pistol|archer|one-?arm|one arm|single-?arm|single arm|lever|flag|handstand|hand stand|sit-?up|crunch)\b/i;

/** Static flexibility and breathing vocabulary for the Cool Down. */
export const COOLDOWN_OK_RE =
  /\b(stretch|stretching|cat-?cow|cobra|sphinx|child'?s pose|pigeon|butterfly|seated|supine|lying|standing|forward bend|split|straddle|twist|breathing|hang)\b/i;

const isBand = (e: PoolExercise) => (e.equipment ?? "").toLowerCase().includes("band");

/** Prep sections (Activation / Cool Down) are bodyweight only — never equipment. */
function prepEquipmentOk(e: PoolExercise, _selectedEquipment: string[]): boolean {
  return isBodyweight(e);
}

function prepFilter(
  all: PoolExercise[],
  selectedEquipment: string[],
  dislikedIds: string[],
  match: RegExp,
  strict: boolean,
  limitations: LimitationProfile = { limitations: [] },
): PoolExercise[] {
  const banned = new Set(dislikedIds);
  return all.filter((e) => {
    if (banned.has(e.id)) return false;
    if (!limitationAdmits(e, limitations)) return false;
    if (!prepEquipmentOk(e, selectedEquipment)) return false;
    if (PREP_BAN_RE.test(text(e)) && !prepAllowed(e.name, "activation")) return false;
    if (HOME_APPARATUS_RE.test(text(e))) return false;
    if ((e.difficulty ?? "").toLowerCase() === "advanced") return false;
    if (strict && !match.test(e.name)) return false;
    return true;
  });
}

/**
 * The only vocabulary allowed in 🔥 Activation. Built from the whole library,
 * independent of the session pool, so the section is never empty.
 *
 * Doctrine 14: activation prepares the ACTUAL demand of the Main Workout. When
 * a focus (or an explicit region) is known, the pool is biased to that region
 * so a lower-body strength day never opens with arm-band drills.
 */
/** Prep sections obey the one rule engine (rules.ts / prep-vocabulary). */
function enginePrep(pool: PoolExercise[], section: "activation" | "cooldown"): PoolExercise[] {
  const ok = pool.filter((e) => isLegalExercise(e, { category: "STRENGTH" as Category, format: "REPS & SETS" as Format, section }));
  const out = ok.length >= 4 ? ok : pool;
  // Activation is active mobility / stability (rules.ts activationRuleBreak): keep passive stretches out when possible.
  if (section === "activation") {
    const active = out.filter((e) => !isPassiveStretch(e.name));
    if (active.length >= 4) return active;
  }
  return out;
}

export function buildActivationPool(
  all: PoolExercise[],
  opts: {
    selectedEquipment: string[];
    dislikedIds?: string[];
    focus?: StrengthFocus | null;
    region?: BodyRegion;
    limitations?: LimitationProfile;
  },
): PoolExercise[] {
  const disliked = opts.dislikedIds ?? [];
  const lim = opts.limitations ?? { limitations: [] };
  const strict = prepFilter(all, opts.selectedEquipment, disliked, ACTIVATION_OK_RE, true, lim);
  const base =
    strict.length >= 8
      ? strict
      : prepFilter(all, opts.selectedEquipment, disliked, ACTIVATION_OK_RE, false, lim);

  const region = opts.region ?? focusRegion(opts.focus ?? null);
  if (region === "full") return enginePrep(base, "activation");
  const relevant = base.filter((e) => {
    const r = regionOf(e);
    return r === region || r === "full" || (region === "lower" && r === "core");
  });
  return enginePrep(relevant.length >= 6 ? relevant : base, "activation");
}


/** The only vocabulary allowed in 🧘 Cool Down: static stretches and breathing. */
export function buildCooldownPool(
  all: PoolExercise[],
  opts: { selectedEquipment: string[]; dislikedIds?: string[]; limitations?: LimitationProfile },
): PoolExercise[] {
  const disliked = opts.dislikedIds ?? [];
  const lim = opts.limitations ?? { limitations: [] };
  const strict = prepFilter(all, opts.selectedEquipment, disliked, COOLDOWN_OK_RE, true, lim).filter(
    (e) => STRETCH_RE.test(e.name) || COOLDOWN_OK_RE.test(e.name),
  );
  if (strict.length >= 6) return enginePrep(strict, "cooldown");
  return enginePrep(prepFilter(all, opts.selectedEquipment, disliked, COOLDOWN_OK_RE, false, lim), "cooldown");
}

/** Deterministic 31-bit LCG step that stays exact in JavaScript numbers. */
export const nextSeed = (s: number) => (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;

/** Deterministic, rotating selection so two sessions rarely open the same way. */
export function pickPrep(pool: PoolExercise[], count: number, seed: number): PoolExercise[] {
  if (!pool.length) return [];
  const byPart = new Map<string, PoolExercise[]>();
  for (const e of pool) {
    const key = e.body_part ?? "other";
    if (!byPart.has(key)) byPart.set(key, []);
    byPart.get(key)!.push(e);
  }
  const parts = [...byPart.keys()];
  const out: PoolExercise[] = [];
  let s = Math.abs(seed) || 7;
  let guard = 0;
  while (out.length < count && guard < count * 20) {
    guard += 1;
    // 32-bit integer step (Math.imul): a plain multiply loses precision and
    // used to lock onto one body part, returning too few prep exercises.
    s = nextSeed(s);
    const r = s >>> 8;
    const part = parts[r % parts.length]!;
    const list = byPart.get(part)!;
    if (!list.length) {
      if (parts.every((p) => !byPart.get(p)!.length)) break;
      continue;
    }
    const next = list.splice(r % list.length, 1)[0]!;
    if (!out.some((e) => e.id === next.id)) out.push(next);
  }
  // Never return fewer than asked while the pool still has unused exercises.
  for (const e of pool) {
    if (out.length >= count) break;
    if (!out.some((o) => o.id === e.id)) out.push(e);
  }
  return out;
}


function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/**
 * Balanced sample so every body part is represented in the prompt vocabulary.
 * Favourite ids are always carried through, whatever the sample size.
 */
export function samplePool(
  pool: PoolExercise[],
  max = 260,
  favoriteIds: string[] = [],
  recentIds: string[] = [],
): PoolExercise[] {
  if (recentIds.length && pool.length > max) {
    const recent = new Set(recentIds);
    const fresh = pool.filter((e) => !recent.has(e.id) || favoriteIds.includes(e.id));
    if (fresh.length >= Math.max(60, Math.floor(max * 0.6))) pool = fresh;
  }
  if (pool.length <= max) return pool;
  // Coach priority movements (see ./priority) are always carried into the
  // vocabulary so the model can build most of the session from them.
  const prio = priorityIds(pool);
  const favourites = pool.filter((e) => favoriteIds.includes(e.id) || prio.has(e.id));
  const rest = pool.filter((e) => !favourites.includes(e));
  const byPart = new Map<string, PoolExercise[]>();
  for (const e of rest) {
    const key = e.body_part ?? "other";
    if (!byPart.has(key)) byPart.set(key, []);
    byPart.get(key)!.push(e);
  }
  const budget = Math.max(0, max - favourites.length);
  const per = Math.max(8, Math.ceil(budget / Math.max(1, byPart.size)));
  const out: PoolExercise[] = [];
  for (const list of byPart.values()) out.push(...shuffle(list).slice(0, per));
  return [...favourites, ...shuffle(out).slice(0, budget)];
}
