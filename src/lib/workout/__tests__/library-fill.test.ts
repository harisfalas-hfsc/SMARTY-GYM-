import { describe, expect, it } from "vitest";
import { exerciseRuleBreaks, workoutRuleBreaks } from "../rules";
import { mergeLibraryFill, fillEligible, LIBRARY_FILL_TARGET } from "../library-fill";
import { combinationShortageMessage } from "../combined-picks";
import { distinctFilterValues } from "@/lib/seo/exercise-public.server";

const row = (id: string, name: string, target: string, equipment = "dumbbell", difficulty = "intermediate") => ({
  id, name, target_muscle: target, equipment, difficulty, body_part: "upper arms", secondary_muscles: [], category: "strength",
  movement_pattern: null, body_region: null, gif_path: `gifs/${id}.gif`,
});

describe("member library fill (Strength / Muscle Building)", () => {
  const ctx = { category: "MUSCLE BUILDING" as const, format: "REPS & SETS" as const };
  it("a library curl outside Haris's list is legal only for member-built sessions", () => {
    const curl = row("c", "dumbbell zottman curl", "biceps");
    expect(exerciseRuleBreaks(curl, ctx).join()).toMatch(/Strength & Muscle Hypertrophy list/);
    expect(exerciseRuleBreaks(curl, { ...ctx, libraryFill: true })).toEqual([]);
    expect(workoutRuleBreaks([curl], [curl], { ...ctx, level: "intermediate" }).join()).toMatch(/Strength & Muscle Hypertrophy list/);
  });
  it("safety and realism rules still apply to library fill", () => {
    expect(exerciseRuleBreaks(row("p", "pistol squat", "quads", "body weight"), { ...ctx, libraryFill: true }).length).toBeGreaterThan(0);
  });
  it("fills only the muscle the list cannot cover, up to the target", () => {
    const listed = [row("b1", "dumbbell biceps curl", "biceps"), ...Array.from({ length: 9 }, (_, i) => row(`p${i}`, `dumbbell press ${"x".repeat(i)}`, "pectorals"))];
    const wide = [...listed,
      ...Array.from({ length: 12 }, (_, i) => row(`w${i}`, `dumbbell curl variant ${String.fromCharCode(97 + i)}`, "biceps")),
      row("wp", "dumbbell extra press", "pectorals")];
    const merged = mergeLibraryFill(listed, wide, "CHEST + BICEPS", null);
    const added = merged.filter((e) => !listed.includes(e));
    expect(added.every((e) => e.target_muscle === "biceps")).toBe(true);
    expect(added.length).toBeLessThanOrEqual(LIBRARY_FILL_TARGET - 1);
    expect(merged.slice(0, listed.length)).toEqual(listed);
  });
  it("never fills with stretches, poses or skill moves", () => {
    expect(fillEligible({ name: "rear deltoid stretch", equipment: "body weight" })).toBe(false);
    expect(fillEligible({ name: "muscle up", equipment: "body weight" })).toBe(false);
    expect(fillEligible({ name: "kettlebell double snatch", equipment: "kettlebell" })).toBe(false);
    expect(fillEligible({ name: "dumbbell zottman curl", equipment: "dumbbell" })).toBe(true);
  });
  it("prefers the chosen equipment over bodyweight when filling", () => {
    const wide = [row("bw", "triceps dip", "triceps", "body weight"), row("db", "dumbbell kickback", "triceps")];
    const merged = mergeLibraryFill([], wide, "ARMS", "triceps", 1, true);
    expect(merged.map((e) => e.id)).toEqual(["db"]);
  });
});

describe("combination shortage message", () => {
  it("names the muscle the library cannot fill with that equipment", () => {
    const pool = [row("c1", "dumbbell bench press", "pectorals"), row("c2", "dumbbell fly", "pectorals"), row("c3", "dumbbell incline press", "pectorals"), row("s1", "dumbbell lateral raise", "delts")] as never;
    expect(combinationShortageMessage(pool, "CHEST + SHOULDERS", 4, 0, "Bodyweight")).toMatch(/enough different Shoulders exercises for Bodyweight/);
  });
});

describe("exercise library filter values", () => {
  it("lists each value once regardless of capital letters", () => {
    expect(distinctFilterValues(["Back", "back", " Upper Legs", "upper legs", null, ""])).toEqual(["back", "upper legs"]);
  });
});
