import { MEMBERSHIP_PLANS, type MembershipPlan } from "./membership-plans";

/**
 * What a member gives up by deleting their account, in plain sentences.
 * Deleting stops a renewing membership at once and refunds nothing.
 */
export function deleteAccountWarnings(input: {
  premium: boolean;
  plan: MembershipPlan | null;
  isAdmin?: boolean;
}): string[] {
  const lines: string[] = [];
  if (input.premium && !input.isAdmin) {
    if (input.plan === "lifetime") {
      lines.push(
        "Your Lifetime membership ends permanently with your account and is not refunded. To train with SmartyGym again you would need to buy a new membership.",
      );
    } else if (input.plan) {
      lines.push(
        `Your ${MEMBERSHIP_PLANS[input.plan].name} membership is cancelled immediately, with no further payments. You lose Premium access right away and the time you already paid for is not refunded.`,
      );
    } else {
      lines.push("Your Premium access ends with your account and cannot be restored.");
    }
  }
  lines.push("You can sign up again later with the same email, but the new account starts empty.");
  return lines;
}
