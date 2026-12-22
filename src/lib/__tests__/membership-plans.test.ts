import { describe, expect, it } from "vitest";
import {
  MEMBERSHIP_PLANS,
  annualMonthlyEquivalentCents,
  annualSavingPercent,
  planNotice,
  planOfAmount,
  planOfPriceId,
  planPriceLabel,
  planRenews,
} from "../membership-plans";

describe("membership plans", () => {
  it("Monthly is €6.99, Annual is €49.99 and Lifetime is €119.99", () => {
    expect(MEMBERSHIP_PLANS.monthly.cents).toBe(699);
    expect(MEMBERSHIP_PLANS.annual.cents).toBe(4999);
    expect(MEMBERSHIP_PLANS.lifetime.cents).toBe(11999);
  });
  it("Annual works out at €4.17 a month and saves 40%", () => {
    expect(annualMonthlyEquivalentCents()).toBe(417);
    expect(annualSavingPercent()).toBe(40);
  });
  it("Lifetime is paid once and never renews", () => {
    expect(planRenews("lifetime")).toBe(false);
    expect(planRenews("monthly")).toBe(true);
    expect(planRenews("annual")).toBe(true);
  });
  it("recognises each plan from its saved price", () => {
    expect(planOfPriceId("membership_lifetime")).toBe("lifetime");
    expect(planOfPriceId("membership_annual")).toBe("annual");
    expect(planOfPriceId("membership_monthly")).toBe("monthly");
    expect(planOfPriceId(null)).toBeNull();
  });
  it("recognises each plan from the amount paid, including the earlier €9.99 monthly price", () => {
    expect(planOfAmount(699)).toBe("monthly");
    expect(planOfAmount(999)).toBe("monthly");
    expect(planOfAmount(4999)).toBe("annual");
    expect(planOfAmount(11999)).toBe("lifetime");
  });
  it("names the plan and its price in notices", () => {
    expect(planNotice("annual")).toBe("SmartyGym Annual membership (€49.99/year)");
    expect(planNotice("monthly")).toBe("SmartyGym Monthly membership (€6.99/month)");
    expect(planNotice("lifetime")).toBe("SmartyGym Lifetime membership (€119.99 once)");
  });
  it("a member who joined at €9.99 keeps seeing €9.99", () => {
    expect(planPriceLabel("monthly", 999)).toBe("€9.99/month");
    expect(planNotice("monthly", 999)).toBe("SmartyGym Monthly membership (€9.99/month)");
    expect(planPriceLabel("monthly", null)).toBe("€6.99/month");
  });
});
