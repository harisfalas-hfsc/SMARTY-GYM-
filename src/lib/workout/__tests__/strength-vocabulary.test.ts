import { describe, expect, it } from "vitest";
import { exerciseRuleBreaks, workoutRuleBreaks } from "../rules";
import { STRENGTH_EXERCISES, isStrengthBodyweightListExercise, isStrengthEquipmentListExercise } from "../strength-vocabulary";

const ex = (name: string, equipment: string) => ({ id: name, name, equipment, difficulty: "beginner", body_part: null, target_muscle: null });
const ctx = { category: "STRENGTH" as const, format: "REPS & SETS" as const };

describe("SmartyGym Strength & Muscle Hypertrophy list", () => {
  it("has 50 bodyweight + 50 machines + 50 free weights", () => {
    expect(STRENGTH_EXERCISES).toHaveLength(256);
    expect(STRENGTH_EXERCISES.filter((e) => e.group === "bodyweight")).toHaveLength(51);
    expect(STRENGTH_EXERCISES.filter((e) => e.group === "machine")).toHaveLength(73);
    expect(STRENGTH_EXERCISES.filter((e) => e.group === "free")).toHaveLength(115);
    expect(STRENGTH_EXERCISES.filter((e) => e.group === "band")).toHaveLength(17);
  });
  it("accepts every listed equipment exercise without a second priority whitelist", () => {
    expect(exerciseRuleBreaks(ex("sled 45° leg press", "sled machine"), ctx)).toEqual([]);
    expect(exerciseRuleBreaks(ex("barbell full squat", "barbell"), { ...ctx, category: "MUSCLE BUILDING" })).toEqual([]);
    // On Haris's Strength list but not a priority movement: legal (priority only orders picks).
    expect(exerciseRuleBreaks(ex("smith bench press", "smith machine"), ctx)).toEqual([]);
    expect(exerciseRuleBreaks(ex("barbell preacher curl", "barbell"), { ...ctx, category: "MUSCLE BUILDING" })).toEqual([]);
    expect(exerciseRuleBreaks(ex("dumbbell fly", "dumbbell"), ctx)).toEqual([]);
    expect(exerciseRuleBreaks(ex("smith reverse calf raises", "smith machine"), ctx).join()).toMatch(/equipment Strength & Muscle Hypertrophy list/);
  });
  it("accepts priority Chin-Up consistently in exercise and workout checks", () => {
    expect(exerciseRuleBreaks(ex("push-up", "body weight"), { ...ctx, bodyweightOnly: true })).toEqual([]);
    expect(exerciseRuleBreaks(ex("mountain climber", "body weight"), { ...ctx, bodyweightOnly: true })).toEqual([]);
    expect(exerciseRuleBreaks(ex("chin-up", "body weight"), { ...ctx, bodyweightOnly: true })).toEqual([]);
    const work = [ex("push-up", "body weight"), ex("chin-up", "body weight")];
    expect(workoutRuleBreaks(work, work, { ...ctx, level: "intermediate" })).toEqual([]);
  });
  it("equipment workouts keep bodyweight-list moves available", () => {
    expect(exerciseRuleBreaks(ex("push-up", "body weight"), { ...ctx, bodyweightOnly: false })).toEqual([]);
  });
  it("matches by library name", () => {
    expect(isStrengthEquipmentListExercise({ name: "Lever T-Bar Row" })).toBe(true);
    expect(isStrengthEquipmentListExercise({ name: "farmers walk" })).toBe(true);
    expect(isStrengthBodyweightListExercise({ name: "inverted row" })).toBe(true);
    expect(isStrengthBodyweightListExercise({ name: "Superman" })).toBe(false);
  });
});
