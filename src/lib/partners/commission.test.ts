import { describe, expect, it } from "vitest";
import { commissionLabel, normalizePartnerCode, partnerCommission, partnerPlanShares, suggestPartnerCode } from "./commission";

describe("partner commission", () => {
  it("€6.99 minus 19% VAT is €5.87 net and the partner gets €2.94", () => {
    expect(partnerCommission(699)).toEqual({ netCents: 587, commissionCents: 294 });
    expect(partnerPlanShares().monthly.commissionCents).toBe(294);
  });
  it("a member still paying the earlier €9.99 earns the partner €4.20 on every renewal", () => {
    expect(partnerCommission(999)).toEqual({ netCents: 839, commissionCents: 420 });
  });
  it("€49.99 annual minus 19% VAT is €42.01 net and the partner gets €21.00", () => {
    expect(partnerCommission(4999)).toEqual({ netCents: 4201, commissionCents: 2100 });
    expect(partnerPlanShares().annual.commissionCents).toBe(2100);
  });
  it("€119.99 lifetime minus 19% VAT is €100.83 net and the partner gets €50.42 once", () => {
    expect(partnerCommission(11999)).toEqual({ netCents: 10083, commissionCents: 5042 });
    expect(partnerPlanShares().lifetime.commissionCents).toBe(5042);
  });
  it("ledger lines say which membership was paid", () => {
    expect(commissionLabel("new", 4999)).toBe("New Annual subscriber");
    expect(commissionLabel("renewal", 4999)).toBe("Annual renewal");
    expect(commissionLabel("renewal", 699)).toBe("Monthly renewal");
    expect(commissionLabel("renewal", 999)).toBe("Monthly renewal");
    expect(commissionLabel("new", 11999)).toBe("New Lifetime member");
  });
  it("a zero invoice earns nothing", () => {
    expect(partnerCommission(0).commissionCents).toBe(0);
  });
});

describe("partner codes", () => {
  it("suggests a lowercase code from a name", () => {
    expect(suggestPartnerCode("Nick Bare")).toBe("nickbare");
  });
  it("rejects codes with spaces or symbols", () => {
    expect(normalizePartnerCode("nick bare")).toBeNull();
    expect(normalizePartnerCode("Coach-Marcus")).toBe("coach-marcus");
  });
});
