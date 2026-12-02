// Member-built Strength / Muscle Building: the owner's lists come first.
// When a requested muscle has too few distinct list movements for the chosen
// equipment (e.g. biceps with kettlebells, triceps with bodyweight), simple
// library exercises that train exactly that muscle fill the gap. Pure; the
// candidates were already checked by every other rule in rules.ts.
import { fineMuscle, matchesMuscleSelection, muscleBucket, parseCombinedFocus } from "./muscle-spread";
import { movementKey } from "./member-quality";
import { isPassiveStretch } from "./rules";

/**
 * Library rows that never fill a Strength / Muscle Building slot: stretches and
 * mobility poses, skills and gymnastics, Olympic-style and ballistic kettlebell
 * lifts, cardio drills, grip gadgets, balance tools and odd variants. Only
 * plain, recognisable loaded or bodyweight strength exercises fill in.
 */
export const FILL_EXCLUDE_RE =
  /\b(stretch|stretches|pose|yoga|sequence|circles?|balance|pilates|hug|boxing|hook|punch|kicks?|snatch|clean|muscle[- ]?up|one arm (chin|pull|dip|push)|l-pull|stalder|impossible|korean|ring|rings|archer|clock|side-to-side|ski|ergometer|quick feet|elevator|body-up|gripper|squeeze|roller|rollerer|slide|swimmer|cobra|upward facing|sphinx|cat-cow|reach|scapula|scapular|against wall|glute-ham|inverse|tate|cuban|skier|drop push|jump|jumping|plyo|thruster|pass through|renegade|seesaw|twist|twisting|rotate|rotation|leg kick|towel|v\. ?\d|male|female|on knees|platform|wipers|pirate|turkish|get up|pelvic|monster|gironda|rocky|push and pull|plank|exercise ball|lower arms|elbow lift|tennis|staircase|isometric)\b/i;
const FILL_EXCLUDE_EQUIPMENT_RE = /stability ball|exercise ball|bosu|roller|rope|assisted|skierg|weighted|tire|hammer|sled/i;

/** Can this library row fill a member's Strength / Muscle Building slot? */
export const fillEligible = (e: { name: string; equipment?: string | null }) =>
  !FILL_EXCLUDE_RE.test(e.name) && !FILL_EXCLUDE_EQUIPMENT_RE.test(e.equipment ?? "") && !isPassiveStretch(e.name);

/** Distinct movements each requested muscle should have available before the library fills in. */
export const LIBRARY_FILL_TARGET = 8;

type Row = { id: string; name: string; target_muscle?: string | null; body_part?: string | null };

/** The muscle slot an exercise serves for this request (null = not requested). */
export function fillBucket(e: Row, focus?: string | null, muscle?: string | null): string | null {
  const selections = parseCombinedFocus(focus);
  if (selections.length) {
    const index = selections.findIndex((s) => matchesMuscleSelection(e, s));
    return index < 0 ? null : `selection-${index}`;
  }
  if (muscle) return "muscle";
  return muscleBucket(e, focus) ?? fineMuscle(e);
}

type FillRow = Row & { equipment?: string | null; difficulty?: string | null };
const isBodyweightRow = (e: FillRow) => /body ?weight/i.test(e.equipment ?? "");

export function mergeLibraryFill<T extends FillRow>(listed: T[], wide: T[], focus?: string | null, muscle?: string | null, target = LIBRARY_FILL_TARGET, equipmentFirst = false, advanced = false): T[] {
  const listedIds = new Set(listed.map((e) => e.id));
  const keys = new Map<string, Set<string>>();
  const keyOf = (e: Row) => movementKey(e.name, focus ?? null);
  for (const e of listed) {
    const b = fillBucket(e, focus, muscle);
    if (!b) continue;
    if (!keys.has(b)) keys.set(b, new Set());
    keys.get(b)!.add(keyOf(e));
  }
  const usedKeys = new Set(listed.map(keyOf));
  // Simplest, most recognisable names first ("dumbbell curl" before long variants).
  const candidates = wide
    .filter((e) => !listedIds.has(e.id) && fillEligible(e))
    // With equipment chosen, that equipment fills first so the session uses it.
    // Advanced sessions fill with non-beginner rows first.
    .sort((a, b) => (equipmentFirst ? Number(isBodyweightRow(a)) - Number(isBodyweightRow(b)) : 0) ||
      (advanced ? Number(a.difficulty === "beginner") - Number(b.difficulty === "beginner") : 0) || a.name.length - b.name.length || a.name.localeCompare(b.name));
  const added: T[] = [];
  for (const e of candidates) {
    const b = fillBucket(e, focus, muscle);
    if (!b) continue;
    const k = keyOf(e);
    if (usedKeys.has(k)) continue;
    const have = keys.get(b) ?? new Set<string>();
    if (have.size >= target) continue;
    have.add(k);
    keys.set(b, have);
    usedKeys.add(k);
    added.push(e);
  }
  return [...listed, ...added];
}
