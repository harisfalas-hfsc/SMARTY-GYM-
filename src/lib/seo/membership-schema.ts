/** Standard paid offers; free-access settings do not change the published plan prices. */
export const MEMBERSHIP_OFFER = {
  "@type": "Offer",
  name: "Monthly membership",
  url: "https://smartygym.com/pricing",
  price: "9.99",
  priceCurrency: "EUR",
  category: "subscription",
  description: "Premium membership at €9.99 per month, no VAT, no Gold tiers or paid feature upgrades; cancel anytime. Pricing applies when paid memberships are enabled.",
  priceSpecification: {
    "@type": "UnitPriceSpecification",
    price: "9.99",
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
  price: "69.99",
  priceCurrency: "EUR",
  category: "subscription",
  description: "The same Premium membership at €69.99 per year, no VAT, no Gold tiers or paid feature upgrades; cancel anytime. Pricing applies when paid memberships are enabled.",
  priceSpecification: {
    "@type": "UnitPriceSpecification",
    price: "69.99",
    priceCurrency: "EUR",
    billingIncrement: 1,
    unitCode: "ANN",
    valueAddedTaxIncluded: false,
  },
};

export const MEMBERSHIP_OFFERS = [MEMBERSHIP_OFFER, MEMBERSHIP_ANNUAL_OFFER];
