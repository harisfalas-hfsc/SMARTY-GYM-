import { describe, expect, it } from "vitest";
import { MEMBERSHIP_ANNUAL_OFFER, MEMBERSHIP_LIFETIME_OFFER, MEMBERSHIP_OFFER, MEMBERSHIP_OFFERS } from "../membership-schema";

describe("standard Premium membership schema", () => {
  it("publishes the flat €6.99 monthly price", () => {
    expect(MEMBERSHIP_OFFER.price).toBe("6.99");
    expect(MEMBERSHIP_OFFER.priceCurrency).toBe("EUR");
    expect(MEMBERSHIP_OFFER.priceSpecification.price).toBe("6.99");
    expect(MEMBERSHIP_OFFER.priceSpecification.billingIncrement).toBe(1);
    expect(MEMBERSHIP_OFFER.priceSpecification.unitCode).toBe("MON");
  });

  it("publishes the €49.99 annual and €119.99 lifetime prices alongside it", () => {
    expect(MEMBERSHIP_ANNUAL_OFFER.price).toBe("49.99");
    expect(MEMBERSHIP_LIFETIME_OFFER.price).toBe("119.99");
    expect(MEMBERSHIP_ANNUAL_OFFER.priceSpecification.unitCode).toBe("ANN");
    expect(MEMBERSHIP_OFFERS).toHaveLength(3);
  });

  it("does not represent VAT as part of the membership price", () => {
    expect(MEMBERSHIP_OFFER.priceSpecification.valueAddedTaxIncluded).toBe(false);
  });
});