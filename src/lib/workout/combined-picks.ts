import { parseCombinedFocus, selectionIndexOf, muscleBucket } from "./muscle-spread";
import { isPriorityExercise } from "./priority";
import { strengthPriorityOf } from "./strength-priority";
import { movementKey } from "./member-quality";
import type { PoolExercise } from "./pool.server";
import { equipmentFamilyOf } from "./doctrine";

/** Narrow muscles may have fewer approved movements; reserve the Finisher before filling Main. */
export function combinationFits(pool: PoolExercise[], focus: string, mainCount: number, finisherCount: number): boolean {
  const selections = parseCombinedFocus(focus);
  if (selections.length !== 2) return false;
  // Capacity counts every legal pool movement (the owner's lists); priority only orders picks.
  const capacity = selections.map((_, i) => new Set(pool
    .filter((e) => selectionIndexOf(e, selections) === i)
    .map((e) => movementKey(e.name, focus))).size);
  return (capacity[0] ?? 0) >= Math.ceil(mainCount / 2) + Math.ceil(finisherCount / 2) &&
    (capacity[1] ?? 0) >= Math.floor(mainCount / 2) + Math.floor(finisherCount / 2);
}
export function combinedMainCount(pool: PoolExercise[], focus: string, desired: number, minimum: number, finisherCount: number): number {
  if (parseCombinedFocus(focus).length !== 2) return desired;
  const floor = finisherCount ? Math.max(minimum, finisherCount + 1) : minimum;
  // The Main Workout always outnumbers the Finisher (rules.ts), even when the clock fits fewer.
  const capped = Math.min(Math.max(desired, floor), 6);
  for (let n = capped; n >= floor; n--) {
    if (combinationFits(pool, focus, n, finisherCount)) return n;
  }
  return capped; // The full gate refuses it; never weaken the level minimum or fill with repeats.
}

/** Pick a legal family subset with capacity for BOTH blocks before allocating slots. */
export function combinedEquipmentPool(
  pool: PoolExercise[], focus: string, desired: number, minimum: number, finisherCount: number,
  limit: number, favorites: string[], seed: number,
): PoolExercise[] {
  const families = [...new Set(pool.map((e) => equipmentFamilyOf(e.equipment)).filter((f) => f !== "bodyweight"))].sort();
  if (families.length <= limit) return pool;
  const subsets: string[][] = [];
  const visit = (start: number, picked: string[]) => {
    if (picked.length === limit) { subsets.push(picked); return; }
    for (let i = start; i < families.length; i++) {
      const family = families[i];
      if (family) visit(i + 1, [...picked, family]);
    }
  };
  visit(0, []);
  const candidates = subsets.map((families, index) => {
    const selected = pool.filter((e) => equipmentFamilyOf(e.equipment) === "bodyweight" || families.includes(equipmentFamilyOf(e.equipment)));
    const count = combinedMainCount(selected, focus, desired, minimum, finisherCount);
    return { selected, count, fits: combinationFits(selected, focus, count, finisherCount), favorites: selected.filter((e) => favorites.includes(e.id)).length, rank: (index + (seed >>> 0)) % subsets.length };
  }).filter((c) => c.fits);
  candidates.sort((a, b) => b.count - a.count || b.favorites - a.favorites || b.selected.length - a.selected.length || a.rank - b.rank);
  // No legal subset: retain a bounded pool, allowing the full gate to refuse it.
  return candidates[0]?.selected ?? pool.filter((e) => equipmentFamilyOf(e.equipment) === "bodyweight" || families.slice(0, limit).includes(equipmentFamilyOf(e.equipment)));
}

/** The pool already enforces safety, equipment, pictures and closed lists. */
export function pickCombined(
  pool: PoolExercise[], count: number, focus: string,
  options: { seed: number; favorites: string[]; excluded?: PoolExercise[]; advanced?: boolean; accessory?: boolean },
): PoolExercise[] {
  const selections = parseCombinedFocus(focus);
  if (selections.length !== 2) return [];
  const keys = new Set((options.excluded ?? []).map((e) => movementKey(e.name, focus)));
  const chosen: PoolExercise[][] = [[], []];
  const rank = (id: string) => {
    let n = options.seed | 0;
    for (const c of id) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
    return n >>> 0;
  };
  // The pool holds only legal list movements; coach priority movements are picked first.
  const eligible = pool;
  for (let slot = 0; slot < count; slot++) {
    const index = slot % 2;
    const group = chosen[index];
    const selection = selections[index];
    if (!selection || !group) break;
    const candidates = eligible.filter((e) => selectionIndexOf(e, selections) === index && !keys.has(movementKey(e.name, focus)));
    const represented = new Set(group.map((e) => muscleBucket(e, selection.focus)));
    const score = (e: PoolExercise) =>
      Number(Boolean(options.advanced) && e.difficulty === "beginner") * 64 +
      Number(!selection.muscle && represented.has(muscleBucket(e, selection.focus))) * 32 +
      Number((e.equipment ?? "").toLowerCase().includes("body weight")) * 8 +
      Number(!strengthPriorityOf(e) && !isPriorityExercise(e)) * 4 +
      ((strengthPriorityOf(e)?.tier ?? 3) - 1) * 0.5 +
      Number(!options.favorites.includes(e.id)) * 2 +
      Number(Boolean(/fly|curl|lateral raise|extension|pushdown/i.test(e.name)) !== Boolean(options.accessory));
    candidates.sort((a, b) => score(a) - score(b) || rank(a.id) - rank(b.id));
    const next = candidates[0];
    // Never silently substitute the other group or double the workout volume.
    if (!next) break;
    group.push(next);
    keys.add(movementKey(next.name, focus));
  }
  // Deterministic variations: alternating muscle groups or normal grouped sets.
  if (options.seed % 2) return chosen.flat();
  const result: PoolExercise[] = [];
  for (let i = 0; i < count; i++) {
    const e = chosen[i % 2]?.[Math.floor(i / 2)];
    if (e) result.push(e);
  }
  return result;
}
/** Distinct movements the pool holds for each of the two selections. */
export function combinationCapacity(pool: PoolExercise[], focus: string): number[] {
  const selections = parseCombinedFocus(focus);
  return selections.map((_, i) => new Set(pool
    .filter((e) => selectionIndexOf(e, selections) === i)
    .map((e) => movementKey(e.name, focus))).size);
}

const title = (s: string) => s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

/** Plain explanation naming the muscle the library cannot fill with the chosen equipment. */
export function combinationShortageMessage(pool: PoolExercise[], focus: string, mainCount: number, finisherCount: number, equipmentLabel: string): string {
  const selections = parseCombinedFocus(focus);
  const capacity = combinationCapacity(pool, focus);
  const need = [Math.ceil(mainCount / 2) + Math.ceil(finisherCount / 2), Math.floor(mainCount / 2) + Math.floor(finisherCount / 2)];
  const short = selections
    .map((s, i) => ({ label: title(s.muscle || s.focus), have: capacity[i] ?? 0, need: need[i] ?? 0 }))
    .filter((x) => x.have < x.need);
  const names = short.map((x) => x.label).join(" and ");
  return names
    ? `The exercise library doesn't have enough different ${names} exercises for ${equipmentLabel} to build this session without repeating a movement. Add equipment (for example Dumbbells or Full Gym), choose a shorter duration, or pick another muscle. Nothing was saved.`
    : "Not enough suitable exercises match this muscle combination, equipment and duration without repeating movements. Choose different equipment or a shorter duration. Nothing was saved.";
}
