import { describe, expect, it } from "vitest";
import { STRENGTH_PRIORITY, isStrengthPriorityExercise, orderedStrengthPriority } from "../strength-priority";
import { isStrengthEquipmentListExercise } from "../strength-vocabulary";
import { orderedPriority } from "../priority";
import { matchesMuscleSelection, muscleRequestBreak } from "../muscle-spread";
import { isLegalExercise } from "../rules";

const row = (name: string, target_muscle: string, equipment = "dumbbell") =>
  ({ id: name, name, target_muscle, equipment, body_part: null, difficulty: "intermediate", gif_path: "x.gif" }) as never;

describe("Haris's Strength / Muscle Building priority exercises", () => {
  it("every mapped entry is on the Strength list, so it is allowed (liked by default)", () => {
    for (const e of STRENGTH_PRIORITY) if (e.library) expect(isStrengthEquipmentListExercise({ name: e.library })).toBe(true);
  });
  it("maps different library names to Haris's exercise", () => {
    expect(isStrengthPriorityExercise({ name: "dumbbell seated shoulder press" })).toBe(true);
    expect(isStrengthPriorityExercise({ name: "barbell full squat" })).toBe(true);
    expect(STRENGTH_PRIORITY.find((e) => e.name === "Kettlebell Deadlift")?.library).toBeNull();
  });
  it("orders tier 1 compounds before isolation, only for Strength and Muscle Building", () => {
    const pool = [row("dumbbell fly", "pectorals"), row("dumbbell bench press", "pectorals")];
    expect(orderedStrengthPriority(pool).map((e: { name: string }) => e.name)).toEqual(["dumbbell bench press", "dumbbell fly"]);
    expect(orderedPriority([row("dumbbell decline fly", "pectorals")], "STRENGTH")).toHaveLength(1);
    expect(orderedPriority([row("dumbbell decline fly", "pectorals")], "CARDIO")).toHaveLength(0);
  });
  it("Haris's muscle counts: Romanian deadlift serves hamstrings and still glutes", () => {
    const rdl = row("dumbbell romanian deadlift", "glutes");
    expect(muscleRequestBreak(rdl, "LEGS", "hamstrings")).toBeNull();
    expect(muscleRequestBreak(rdl, "LEGS", "glutes")).toBeNull();
    expect(matchesMuscleSelection(rdl, { focus: "LEGS", muscle: "hamstrings" } as never)).toBe(true);
  });
  it("new entries are legal in Strength work", () => {
    expect(isLegalExercise(row("dumbbell tate press", "triceps"), { category: "STRENGTH", format: "REPS & SETS", section: "work" })).toBe(true);
  });
});

describe("the exercise library tag decides the muscle group", () => {
  const dbPullover = { name: "dumbbell pullover", target_muscle: "pectorals", body_part: "chest" };
  const dbStraight = { name: "dumbbell straight arm pullover", target_muscle: "pectorals", body_part: "chest" };
  const squat = { name: "barbell full squat", target_muscle: "glutes", body_part: "upper legs" };
  it("keeps a chest-tagged pullover out of Back and Back + Biceps", async () => {
    const { fineMuscle, muscleBucket, combinationIssues } = await import("../muscle-spread");
    expect(fineMuscle(dbPullover)).toBe("chest");
    expect(muscleBucket(dbStraight, "BACK")).toBeNull();
    expect(matchesMuscleSelection(dbStraight, { focus: "BACK", muscle: "" })).toBe(false);
    expect(matchesMuscleSelection(dbStraight, { focus: "CHEST", muscle: "" })).toBe(true);
    const row = { name: "dumbbell bent over row", target_muscle: "upper back", body_part: "back" };
    const curl = { name: "dumbbell biceps curl", target_muscle: "biceps", body_part: "upper arms" };
    expect(combinationIssues("BACK + BICEPS", [row, dbStraight, curl, { ...curl, name: "barbell curl" }], []))
      .toContain('"dumbbell straight arm pullover" is outside the requested muscle combination.');
  });
  it("never lets a list move an exercise to another body region", async () => {
    const { fineMuscle } = await import("../muscle-spread");
    expect(fineMuscle({ name: "barbell bent over row", target_muscle: "pectorals" })).toBe("chest");
  });
  it("still lets the priority list refine a muscle inside the library's region", async () => {
    const { fineMuscle } = await import("../muscle-spread");
    expect(fineMuscle(squat)).toBe("quads");
  });
});

it("keeps shoulder-tagged rear-delt work out of a Back combination", () => {
  const rearDelt = { name: "dumbbell rear delt row (shoulder)", target_muscle: "delts", body_part: "shoulders" };
  expect(matchesMuscleSelection(rearDelt, { focus: "BACK", muscle: "" })).toBe(false);
  expect(matchesMuscleSelection(rearDelt, { focus: "BACK", muscle: "upper back" })).toBe(false);
  expect(matchesMuscleSelection(rearDelt, { focus: "SHOULDERS", muscle: "" })).toBe(true);
});
