import { describe, expect, it } from "vitest";
import {
  MEMBERSHIP_PLANS,
  annualMonthlyEquivalentCents,
  annualSavingPercent,
  planNotice,
  planOfAmount,
  planOfPriceId,
} from "../membership-plans";

describe("membership plans", () => {
  it("Monthly is €9.99 and Annual is €69.99", () => {
    expect(MEMBERSHIP_PLANS.monthly.cents).toBe(999);
    expect(MEMBERSHIP_PLANS.annual.cents).toBe(6999);
  });
  it("Annual works out at €5.83 a month and saves 42%", () => {
    expect(annualMonthlyEquivalentCents()).toBe(583);
    expect(annualSavingPercent()).toBe(42);
  });
  it("recognises each plan from its saved price", () => {
    expect(planOfPriceId("membership_annual")).toBe("annual");
    expect(planOfPriceId("membership_monthly")).toBe("monthly");
    expect(planOfPriceId(null)).toBeNull();
  });
  it("recognises each plan from the amount paid", () => {
    expect(planOfAmount(999)).toBe("monthly");
    expect(planOfAmount(6999)).toBe("annual");
  });
  it("names the plan and its price in renewal notices", () => {
    expect(planNotice("annual")).toBe("SmartyGym Annual membership (€69.99/year)");
    expect(planNotice("monthly")).toBe("SmartyGym Monthly membership (€9.99/month)");
  });
});
