import { describe, expect, it } from "vitest";
import { deleteAccountWarnings } from "./delete-account-warning";
import { pushBlockerFor } from "./web-push";

describe("delete account warning", () => {
  it("tells Monthly and Annual members the membership is cancelled at once with no refund", () => {
    for (const [plan, name] of [["monthly", "Monthly"], ["annual", "Annual"]] as const) {
      const [first] = deleteAccountWarnings({ premium: true, plan });
      expect(first).toContain(`Your ${name} membership is cancelled immediately`);
      expect(first).toContain("not refunded");
    }
  });
  it("tells Lifetime members the membership is lost for good", () => {
    const [first] = deleteAccountWarnings({ premium: true, plan: "lifetime" });
    expect(first).toContain("Lifetime membership ends permanently");
    expect(first).toContain("not refunded");
  });
  it("gives free accounts only the start-over note", () => {
    const lines = deleteAccountWarnings({ premium: false, plan: null });
    expect(lines).toEqual(["You can sign up again later with the same email, but the new account starts empty."]);
  });
  it("never uses long dashes", () => {
    for (const plan of ["monthly", "annual", "lifetime", null] as const) {
      expect(deleteAccountWarnings({ premium: true, plan }).join(" ")).not.toMatch(/[—–]/);
    }
  });
});

describe("browser notification switch", () => {
  const ok = { configured: true, supported: true, framed: false, permission: "default" };
  it("is usable when nothing stands in the way", () => {
    expect(pushBlockerFor(ok)).toBeNull();
    expect(pushBlockerFor({ ...ok, permission: "granted" })).toBeNull();
  });
  it("names the reason it cannot be turned on", () => {
    expect(pushBlockerFor({ ...ok, configured: false })).toBe("not-configured");
    expect(pushBlockerFor({ ...ok, supported: false })).toBe("unsupported");
    expect(pushBlockerFor({ ...ok, framed: true })).toBe("open-in-new-tab");
    expect(pushBlockerFor({ ...ok, permission: "denied" })).toBe("denied");
  });
});
