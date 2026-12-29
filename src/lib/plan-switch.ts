import { MEMBERSHIP_PLANS, type MembershipPlan, planPriceLabel } from "@/lib/membership-plans";

/** The two renewing memberships a member can move between. */
export type SwitchTarget = "monthly" | "annual";

export interface SwitchState {
  plan: MembershipPlan | null;
  status: string | null;
  cancelAtPeriodEnd: boolean;
}

/** The renewing membership a Monthly or Annual member can switch to; none for anyone else. */
export function switchTargetFor(plan: MembershipPlan | null): SwitchTarget | null {
  if (plan === "monthly") return "annual";
  if (plan === "annual") return "monthly";
  return null;
}

/**
 * Why this member cannot schedule a switch to `target` right now, or null when
 * they can. A switch never charges today: it takes effect when the period the
 * member already paid for ends.
 */
export function planSwitchBlocker(state: SwitchState, target: SwitchTarget): string | null {
  if (state.plan === "lifetime") return "You already have a Lifetime membership. Nothing more to pay.";
  if (state.plan !== "monthly" && state.plan !== "annual") return "You need an active Monthly or Annual membership to switch.";
  if (state.status === "past_due" || state.status === "unpaid" || state.status === "paused") {
    return "Your membership is waiting for a payment. Please settle it first, then you can switch.";
  }
  if (state.status !== "active" && state.status !== "trialing") return "You need an active Monthly or Annual membership to switch.";
  if (state.cancelAtPeriodEnd) return "Your membership is set to end. Resume it first, then you can switch.";
  if (state.plan === target) return `You are already on the ${MEMBERSHIP_PLANS[target].name} membership.`;
  return null;
}

/** "Your membership switches to Annual (€49.99/year) on 14 January 2027." style sentence. */
export function switchNotice(target: SwitchTarget, when: string | null): string {
  return `Your membership switches to ${MEMBERSHIP_PLANS[target].name} (${planPriceLabel(target)})${when ? ` on ${when}` : " at the end of your paid period"}. Nothing is charged before that day.`;
}
