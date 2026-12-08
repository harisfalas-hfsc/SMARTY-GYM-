/**
 * The two SmartyGym memberships. Both unlock exactly the same access;
 * only the billing period and price differ.
 */
export type MembershipPlan = "monthly" | "annual";

export const MEMBERSHIP_PLANS = {
  monthly: {
    plan: "monthly",
    priceId: "membership_monthly",
    cents: 999,
    name: "Monthly",
    price: "€9.99",
    period: "month",
    label: "€9.99/month",
  },
  annual: {
    plan: "annual",
    priceId: "membership_annual",
    cents: 6999,
    name: "Annual",
    price: "€69.99",
    period: "year",
    label: "€69.99/year",
  },
} as const;

/** Which membership a saved price belongs to; null when it is neither. */
export function planOfPriceId(priceId: string | null | undefined): MembershipPlan | null {
  if (priceId === MEMBERSHIP_PLANS.annual.priceId) return "annual";
  if (priceId === MEMBERSHIP_PLANS.monthly.priceId) return "monthly";
  return null;
}

/** Which membership a paid amount (integer cents) belongs to. */
export function planOfAmount(cents: number): MembershipPlan {
  const midpoint = (MEMBERSHIP_PLANS.monthly.cents + MEMBERSHIP_PLANS.annual.cents) / 2;
  return cents >= midpoint ? "annual" : "monthly";
}

/** What the annual membership costs per month, in cents. */
export function annualMonthlyEquivalentCents(): number {
  return Math.round(MEMBERSHIP_PLANS.annual.cents / 12);
}

/** How much cheaper a year of Annual is than twelve Monthly payments, in percent. */
export function annualSavingPercent(): number {
  const twelveMonths = MEMBERSHIP_PLANS.monthly.cents * 12;
  return Math.round((1 - MEMBERSHIP_PLANS.annual.cents / twelveMonths) * 100);
}

/** "SmartyGym Annual membership (€69.99/year)" style wording for notices. */
export function planNotice(plan: MembershipPlan): string {
  const p = MEMBERSHIP_PLANS[plan];
  return `SmartyGym ${p.name} membership (${p.label})`;
}
