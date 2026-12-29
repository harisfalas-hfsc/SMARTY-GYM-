import type { StripeEnv } from "@/lib/stripe.server";
import { MEMBERSHIP_PLANS, planNotice, planOfPriceId } from "@/lib/membership-plans";

/** Marks a checkout as the one-time Lifetime membership purchase. */
export const LIFETIME_KIND = "lifetime_membership";

function paymentIdOf(session: any): string {
  const intent = session.payment_intent;
  return (typeof intent === "string" ? intent : intent?.id) ?? session.id;
}

function priceKeyOf(item: any): string | null {
  return item?.price?.lookup_key ?? item?.price?.metadata?.lovable_external_id ?? null;
}

/**
 * Stops every running SmartyGym Monthly or Annual subscription of this member,
 * so a Lifetime member is never charged again. Subscriptions of other products
 * on the same Stripe customer are left alone.
 */
async function stopRenewals(customerId: string, userId: string, env: StripeEnv) {
  const { createStripeClient } = await import("@/lib/stripe.server");
  const stripe = createStripeClient(env);
  const list = await stripe.subscriptions.list({ customer: customerId, status: "all", limit: 100 });
  for (const sub of list.data) {
    if (["canceled", "incomplete_expired"].includes(sub.status)) continue;
    if (sub.metadata?.["userId"] !== userId) continue;
    const plan = planOfPriceId(priceKeyOf(sub.items?.data?.[0]));
    if (plan !== "monthly" && plan !== "annual") continue;
    try {
      await stripe.subscriptions.cancel(sub.id);
    } catch (e) {
      const code = (e as { code?: string; raw?: { code?: string } })?.raw?.code ?? (e as { code?: string })?.code;
      // Already gone at Stripe: nothing left to charge.
      if (code !== "resource_missing") throw e;
    }
  }
}

/**
 * Grants Lifetime access after the one-time payment. Safe to run again for the
 * same payment: every step is idempotent, and it throws so Stripe retries
 * unfinished work.
 */
export async function fulfillLifetimeMembership(db: any, session: any, env: StripeEnv, eventCreated?: number) {
  if (session?.metadata?.kind !== LIFETIME_KIND || session.mode !== "payment") return;
  if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") return;
  const userId = session.metadata?.userId as string | undefined;
  if (!userId) throw new Error("Lifetime payment without a member id.");

  const { data: owner, error: ownerError } = await db.from("profiles").select("id,email,display_name").eq("id", userId).maybeSingle();
  if (ownerError) throw new Error(ownerError.message);
  if (!owner) return;

  const paymentId = paymentIdOf(session);
  const customerId = typeof session.customer === "string" ? session.customer : (session.customer?.id ?? null);
  const { data: existing, error: readError } = await db.from("subscriptions")
    .select("id,environment,provider_subscription_id")
    .eq("user_id", userId).eq("provider", "stripe").maybeSingle();
  if (readError) throw new Error(readError.message);
  // A test payment never replaces a real membership.
  if (existing && existing.environment === "live" && env === "sandbox") return;

  const isNew = existing?.provider_subscription_id !== paymentId;
  if (isNew) {
    const now = new Date().toISOString();
    const { error } = await db.from("subscriptions").upsert(
      {
        user_id: userId,
        provider: "stripe",
        provider_customer_id: customerId,
        provider_subscription_id: paymentId,
        status: "active",
        price_id: MEMBERSHIP_PLANS.lifetime.priceId,
        product_id: null,
        amount_cents: typeof session.amount_total === "number" ? session.amount_total : MEMBERSHIP_PLANS.lifetime.cents,
        current_period_start: now,
        // No end date: Lifetime never expires and never renews.
        current_period_end: null,
        cancel_at_period_end: false,
        // Lifetime replaces any scheduled Monthly/Annual switch.
        pending_price_id: null,
        pending_change_at: null,
        pending_set_at: null,
        environment: env,
        last_event_at: typeof eventCreated === "number" ? eventCreated : null,
        updated_at: now,
      },
      { onConflict: "user_id,provider" },
    );
    if (error) throw new Error(`Lifetime membership save failed: ${error.message}`);
  }

  if (customerId) await stopRenewals(customerId, userId, env);

  const { recordLifetimeCommission } = await import("@/lib/partners/ledger.server");
  await recordLifetimeCommission(db, {
    userId,
    paymentId,
    amountCents: typeof session.amount_total === "number" ? session.amount_total : MEMBERSHIP_PLANS.lifetime.cents,
    currency: session.currency ?? "eur",
    env,
  });

  const { sendLifetimeConfirmation } = await import("./membership-messages.server");
  await sendLifetimeConfirmation(db, { userId, paymentId, amountCents: typeof session.amount_total === "number" ? session.amount_total : MEMBERSHIP_PLANS.lifetime.cents });

  const { sendFirstPremiumWelcome } = await import("@/lib/premium-welcome.server");
  await sendFirstPremiumWelcome({ db, userId });

  try {
    const { notifyAdmins } = await import("@/lib/admin-alert.server");
    await notifyAdmins({
      kind: "Payment",
      title: env === "live" ? "New Lifetime member" : "New Lifetime member (test payment)",
      details: `${owner.display_name ? owner.display_name + ", " : ""}${owner.email ?? userId} bought a ${planNotice("lifetime", session.amount_total)}.`,
      link: "https://smartygym.com/admin",
      dedupeKey: `new-lifetime-${paymentId}`,
    });
  } catch {
    /* alerts never block payments */
  }
}

/** A fully refunded Lifetime payment ends that access and its partner share. */
export async function refundLifetimeMembership(db: any, paymentIntentId: string, env: StripeEnv) {
  const now = new Date().toISOString();
  const { data, error } = await db.from("subscriptions")
    .update({ status: "canceled", current_period_end: now, updated_at: now })
    .eq("provider", "stripe").eq("environment", env)
    .eq("provider_subscription_id", paymentIntentId)
    .eq("price_id", MEMBERSHIP_PLANS.lifetime.priceId)
    .select("id");
  if (error) throw new Error(error.message);
  if (!data?.length) return;
  const { error: shareError } = await db.from("partner_commissions").delete()
    .eq("invoice_id", paymentIntentId).eq("environment", env);
  if (shareError) throw new Error(shareError.message);
}
