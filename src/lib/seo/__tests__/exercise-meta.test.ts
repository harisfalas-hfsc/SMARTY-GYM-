import { describe, expect, it } from "vitest";
import { exerciseDescription, exerciseIntentNames, exerciseTitle } from "../exercise-meta";

describe("exercise guide search text", () => {
  it("titles lead with the exercise name and include how-to and demo", () => {
    expect(exerciseTitle("romanian deadlift")).toBe("Romanian Deadlift: How to Do It, Form & Demo | SmartyGym");
  });
  it("long names stay within 65 characters and keep the brand", () => {
    const t = exerciseTitle("dumbbell single arm neutral grip incline bench press");
    expect(t.length).toBeLessThanOrEqual(65);
    expect(t.endsWith("| SmartyGym")).toBe(true);
  });
  it("description names how to do, demonstration and muscles, ≤160 chars", () => {
    const d = exerciseDescription({ name: "barbell squat", target_muscle: "quads", secondary_muscles: null, equipment: "barbell" });
    expect(d).toContain("How to do Barbell Squat");
    expect(d).toContain("demonstration");
    expect(d).toContain("Muscles worked: quads");
    expect(d.length).toBeLessThanOrEqual(160);
  });
  it("intent phrases cover how to perform and demonstration", () => {
    expect(exerciseIntentNames("Shoulder Press")).toContain("how to perform shoulder press");
    expect(exerciseIntentNames("Shoulder Press")).toContain("shoulder press demonstration");
  });
});
