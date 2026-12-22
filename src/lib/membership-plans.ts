/**
 * The three SmartyGym memberships. All unlock exactly the same access;
 * only how you pay differs: every month, every year, or once for life.
 */
export type MembershipPlan = "monthly" | "annual" | "lifetime";

export const MEMBERSHIP_PLANS = {
  monthly: {
    plan: "monthly",
    priceId: "membership_monthly",
    cents: 699,
    name: "Monthly",
    price: "€6.99",
    period: "month",
    label: "€6.99/month",
  },
  annual: {
    plan: "annual",
    priceId: "membership_annual",
    cents: 4999,
    name: "Annual",
    price: "€49.99",
    period: "year",
    label: "€49.99/year",
  },
  lifetime: {
    plan: "lifetime",
    priceId: "membership_lifetime",
    cents: 11999,
    name: "Lifetime",
    price: "€119.99",
    period: "once",
    label: "€119.99 once",
  },
} as const;

/** The order the memberships are offered in. */
export const PLAN_ORDER: readonly MembershipPlan[] = ["monthly", "annual", "lifetime"];

/** True for the memberships that renew; Lifetime is paid once and never renews. */
export function planRenews(plan: MembershipPlan): boolean {
  return plan !== "lifetime";
}

/** Which membership a saved price belongs to; null when it is none of them. */
export function planOfPriceId(priceId: string | null | undefined): MembershipPlan | null {
  if (priceId === MEMBERSHIP_PLANS.lifetime.priceId) return "lifetime";
  if (priceId === MEMBERSHIP_PLANS.annual.priceId) return "annual";
  if (priceId === MEMBERSHIP_PLANS.monthly.priceId) return "monthly";
  return null;
}

/**
 * Which membership a paid amount (integer cents) belongs to: the one whose
 * price is closest, so payments made at an earlier price are still recognised.
 */
export function planOfAmount(cents: number): MembershipPlan {
  let best: MembershipPlan = "monthly";
  for (const plan of PLAN_ORDER) {
    if (Math.abs(MEMBERSHIP_PLANS[plan].cents - cents) < Math.abs(MEMBERSHIP_PLANS[best].cents - cents)) {
      best = plan;
    }
  }
  return best;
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

function euro(cents: number): string {
  return `€${(cents / 100).toFixed(2)}`;
}

/**
 * "€6.99/month" style price for one membership. Pass the amount the member
 * actually pays so someone who joined at an earlier price sees their own price.
 */
export function planPriceLabel(plan: MembershipPlan, paidCents?: number | null): string {
  const amount = euro(typeof paidCents === "number" && paidCents > 0 ? paidCents : MEMBERSHIP_PLANS[plan].cents);
  return plan === "lifetime" ? `${amount} once` : `${amount}/${MEMBERSHIP_PLANS[plan].period}`;
}

/** "SmartyGym Annual membership (€49.99/year)" style wording for notices. */
export function planNotice(plan: MembershipPlan, paidCents?: number | null): string {
  return `SmartyGym ${MEMBERSHIP_PLANS[plan].name} membership (${planPriceLabel(plan, paidCents)})`;
}

/** One-line summary of all three prices for running copy. */
export const MEMBERSHIP_PRICE_SUMMARY = `${planPriceLabel("monthly")}, ${planPriceLabel("annual")} or ${MEMBERSHIP_PLANS.lifetime.price} once for Lifetime`;
