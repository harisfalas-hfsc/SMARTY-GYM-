import type Stripe from "stripe";
import { MEMBERSHIP_PLANS } from "@/lib/membership-plans";
import type { SwitchTarget } from "@/lib/plan-switch";

function idOf(value: string | { id: string } | null | undefined): string | null {
  if (!value) return null;
  return typeof value === "string" ? value : value.id;
}

/**
 * Schedules a move between Monthly and Annual for the end of the period the
 * member already paid for. Nothing is charged today and no time is lost: the
 * current membership runs to its last day, then the new one starts and is
 * charged in full. Returns the day the switch happens (ISO).
 */
export async function schedulePlanSwitch(
  stripe: Stripe,
  subscriptionId: string,
  target: SwitchTarget,
): Promise<{ changeAt: string }> {
  const prices = await stripe.prices.list({ lookup_keys: [MEMBERSHIP_PLANS[target].priceId], active: true });
  const targetPrice = prices.data[0];
  if (!targetPrice || targetPrice.type !== "recurring") throw new Error("That membership is not available right now.");

  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  const attached = idOf(subscription.schedule as string | { id: string } | null);
  const schedule = attached
    ? await stripe.subscriptionSchedules.retrieve(attached)
    : await stripe.subscriptionSchedules.create({ from_subscription: subscriptionId });

  const nowSec = Math.floor(Date.now() / 1000);
  const current =
    schedule.phases.find((phase) => phase.start_date <= nowSec && phase.end_date > nowSec) ?? schedule.phases[0];
  const currentPrice = idOf(current?.items[0]?.price as string | { id: string } | undefined);
  if (!current || !currentPrice) {
    if (!attached) await stripe.subscriptionSchedules.release(schedule.id).catch(() => undefined);
    throw new Error("Your membership could not be read. Please try again.");
  }

  try {
    await stripe.subscriptionSchedules.update(schedule.id, {
      end_behavior: "release",
      proration_behavior: "none",
      phases: [
        {
          items: [{ price: currentPrice, quantity: 1 }],
          start_date: current.start_date,
          end_date: current.end_date,
        },
        {
          items: [{ price: targetPrice.id, quantity: 1 }],
          proration_behavior: "none",
          duration: { interval: target === "annual" ? "year" : "month", interval_count: 1 },
          // Keeps the member and partner references on the membership after the switch.
          metadata: { ...subscription.metadata },
        },
      ],
    });
  } catch (error) {
    // Leave the membership exactly as it was when the switch could not be saved.
    if (!attached) await stripe.subscriptionSchedules.release(schedule.id).catch(() => undefined);
    throw error;
  }

  return { changeAt: new Date(current.end_date * 1000).toISOString() };
}

/**
 * Removes a scheduled switch: the member simply stays on the membership they
 * have now. Returns false when nothing was scheduled.
 */
export async function releasePlanSwitch(stripe: Stripe, subscriptionId: string): Promise<boolean> {
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  const attached = idOf(subscription.schedule as string | { id: string } | null);
  if (!attached) return false;
  await stripe.subscriptionSchedules.release(attached);
  return true;
}

/** Saves (or clears) the scheduled switch on the member's own membership record. */
export async function savePendingSwitch(
  db: any,
  subscriptionId: string,
  pending: { target: SwitchTarget; changeAt: string } | null,
) {
  const { error } = await db
    .from("subscriptions")
    .update({
      pending_price_id: pending ? MEMBERSHIP_PLANS[pending.target].priceId : null,
      pending_change_at: pending ? pending.changeAt : null,
      pending_set_at: pending ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq("provider", "stripe")
    .eq("provider_subscription_id", subscriptionId);
  if (error) throw new Error(error.message);
}

/**
 * What a Stripe subscription event means for the saved switch: clear it once
 * the switch has happened, or once it was removed after the member asked for it.
 */
export function pendingSwitchAfterEvent(
  saved: { pending_price_id?: string | null; pending_set_at?: string | null },
  event: { priceId: string | null; hasSchedule: boolean; created?: number | undefined },
): "keep" | "clear" {
  if (!saved.pending_price_id) return "keep";
  if (event.priceId === saved.pending_price_id) return "clear";
  if (event.hasSchedule) return "keep";
  const setAt = saved.pending_set_at ? Math.floor(Date.parse(saved.pending_set_at) / 1000) : 0;
  // An older "no schedule" event must not erase a switch requested after it.
  return typeof event.created === "number" && event.created > setAt ? "clear" : "keep";
}
