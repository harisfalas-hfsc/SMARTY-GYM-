import { describe, expect, it } from "vitest";
import { commissionLabel, normalizePartnerCode, partnerCommission, partnerPlanShares, suggestPartnerCode } from "./commission";

describe("partner commission", () => {
  it("€9.99 minus 19% VAT is €8.39/€8.40 net and the partner gets €4.20", () => {
    expect(partnerCommission(999)).toEqual({ netCents: 839, commissionCents: 420 });
  });
  it("renewals earn the same share as the first month", () => {
    expect(partnerCommission(999).commissionCents).toBe(420);
  });
  it("€69.99 annual minus 19% VAT is €58.82 net and the partner gets €29.41", () => {
    expect(partnerCommission(6999)).toEqual({ netCents: 5882, commissionCents: 2941 });
    expect(partnerPlanShares().annual.commissionCents).toBe(2941);
    expect(partnerPlanShares().monthly.commissionCents).toBe(420);
  });
  it("ledger lines say which membership was paid", () => {
    expect(commissionLabel("new", 6999)).toBe("New Annual subscriber");
    expect(commissionLabel("renewal", 6999)).toBe("Annual renewal");
    expect(commissionLabel("renewal", 999)).toBe("Monthly renewal");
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
