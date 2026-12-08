import { describe, expect, it } from "vitest";
import { MEMBERSHIP_ANNUAL_OFFER, MEMBERSHIP_OFFER, MEMBERSHIP_OFFERS } from "../membership-schema";

describe("standard Premium membership schema", () => {
  it("publishes the flat €9.99 monthly price", () => {
    expect(MEMBERSHIP_OFFER.price).toBe("9.99");
    expect(MEMBERSHIP_OFFER.priceCurrency).toBe("EUR");
    expect(MEMBERSHIP_OFFER.priceSpecification.price).toBe("9.99");
    expect(MEMBERSHIP_OFFER.priceSpecification.billingIncrement).toBe(1);
    expect(MEMBERSHIP_OFFER.priceSpecification.unitCode).toBe("MON");
  });

  it("publishes the €69.99 annual price alongside it", () => {
    expect(MEMBERSHIP_ANNUAL_OFFER.price).toBe("69.99");
    expect(MEMBERSHIP_ANNUAL_OFFER.priceSpecification.unitCode).toBe("ANN");
    expect(MEMBERSHIP_OFFERS).toHaveLength(2);
  });

  it("does not represent VAT as part of the membership price", () => {
    expect(MEMBERSHIP_OFFER.priceSpecification.valueAddedTaxIncluded).toBe(false);
  });
});