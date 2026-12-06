import { describe, it, expect } from "vitest";
import { stripDashes } from "./no-dashes";
describe("stripDashes", () => {
  it("removes every dash from text", () => {
    const out = stripDashes("front—it is powered. The chain—a network—represents 8–12 reps <strong>Hips</strong> — drive");
    expect(out).not.toMatch(/[—–]/);
    expect(out).toContain("8 to 12");
    expect(out).toContain("<strong>Hips</strong>: drive");
  });
  it("titles use a colon", () => {
    expect(stripDashes("HIIT vs Strength — Which?", "title")).toBe("HIIT vs Strength: Which?");
  });
});
