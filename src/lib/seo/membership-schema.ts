/** Standard paid offers; free-access settings do not change the published plan prices. */
export const MEMBERSHIP_OFFER = {
  "@type": "Offer",
  name: "Monthly membership",
  url: "https://smartygym.com/pricing",
  price: "6.99",
  priceCurrency: "EUR",
  category: "subscription",
  description: "Premium membership at €6.99 per month, no VAT, no Gold tiers or paid feature upgrades; cancel anytime. Pricing applies when paid memberships are enabled.",
  priceSpecification: {
    "@type": "UnitPriceSpecification",
    price: "6.99",
    priceCurrency: "EUR",
    billingIncrement: 1,
    unitCode: "MON",
    valueAddedTaxIncluded: false,
  },
};

/** The same membership billed once a year. */
export const MEMBERSHIP_ANNUAL_OFFER = {
  "@type": "Offer",
  name: "Annual membership",
  url: "https://smartygym.com/pricing",
  price: "49.99",
  priceCurrency: "EUR",
  category: "subscription",
  description: "The same Premium membership at €49.99 per year, no VAT, no Gold tiers or paid feature upgrades; cancel anytime. Pricing applies when paid memberships are enabled.",
  priceSpecification: {
    "@type": "UnitPriceSpecification",
    price: "49.99",
    priceCurrency: "EUR",
    billingIncrement: 1,
    unitCode: "ANN",
    valueAddedTaxIncluded: false,
  },
};

/** The same membership paid once, for life. */
export const MEMBERSHIP_LIFETIME_OFFER = {
  "@type": "Offer",
  name: "Lifetime membership",
  url: "https://smartygym.com/pricing",
  price: "119.99",
  priceCurrency: "EUR",
  description: "The same Premium membership for a single payment of €119.99, no VAT: lifetime access to everything, all future workouts and updates included, no renewals. Pricing applies when paid memberships are enabled.",
};

export const MEMBERSHIP_OFFERS = [MEMBERSHIP_OFFER, MEMBERSHIP_ANNUAL_OFFER, MEMBERSHIP_LIFETIME_OFFER];
