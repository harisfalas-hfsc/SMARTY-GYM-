import { describe, expect, it } from "vitest";
import { abandonedAlertDue } from "@/lib/workout-validation";

describe("abandoned workout alert", () => {
  it("is due for an attempt that was never reported", () => {
    expect(abandonedAlertDue({ abandoned_alert_at: null })).toBe(true);
    expect(abandonedAlertDue({})).toBe(true);
  });

  it("is never due again once reported, however long ago", () => {
    expect(abandonedAlertDue({ abandoned_alert_at: "2026-12-01T03:00:00.000Z" })).toBe(false);
    expect(abandonedAlertDue({ abandoned_alert_at: new Date().toISOString() })).toBe(false);
  });
});
