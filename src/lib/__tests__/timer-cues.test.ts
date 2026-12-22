import { describe, expect, it } from "vitest";
import { countdownCue } from "../timer-beep";

describe("training countdown sounds", () => {
  it("ticks on 3, 2 and 1 only", () => {
    expect([5, 4, 3, 2, 1].map(countdownCue)).toEqual([null, null, "tick", "tick", "tick"]);
  });
  it("marks zero as the end of the countdown", () => {
    expect(countdownCue(0)).toBe("zero");
  });
});
