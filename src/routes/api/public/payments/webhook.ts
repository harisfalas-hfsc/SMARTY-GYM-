import { createFileRoute } from "@tanstack/react-router";
import { type StripeEnv, verifyWebhook } from "@/lib/stripe.server";
import type { CancellationEvent } from "@/lib/subscription-cancellation";
import { planNotice, planOfPriceId } from "@/lib/membership-plans";

async function db() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as any;
}

function iso(seconds: number | null | undefined): string | null {
  return seconds ? new Date(seconds * 1000).toISOString() : null;
}

function priceIdOf(item: any): string | null {
  return item?.price?.lookup_key ?? item?.price?.metadata?.lovable_external_id ?? item?.price?.id ?? null;
}

async function upsertSubscription(subscription: any, env: StripeEnv, eventCreated?: number) {
  const item = subscription.items?.data?.[0];
  const userId = subscription.metadata?.userId;
  const supabase = await db();

  const row = {
    provider: "stripe",
    provider_customer_id:
      typeof subscription.customer === "string" ? subscription.customer : subscription.customer?.id,
    provider_subscription_id: subscription.id,
    status: subscription.status,
    price_id: priceIdOf(item),
    product_id: typeof item?.price?.product === "string" ? item.price.product : null,
    current_period_start: iso(item?.current_period_start ?? subscription.current_period_start),
    current_period_end: iso(item?.current_period_end ?? subscription.current_period_end),
    cancel_at_period_end: Boolean(subscription.cancel_at_period_end),
    // What this member pays per period; members who joined at an earlier price keep theirs.
    ...(typeof item?.price?.unit_amount === "number" && { amount_cents: item.price.unit_amount }),
    environment: env,
    // Stored as unix seconds (bigint column).
    last_event_at: typeof eventCreated === "number" ? eventCreated : null,
    updated_at: new Date().toISOString(),
  };

  const { data: existing } = await supabase
    .from("subscriptions")
    .select("id,user_id,last_event_at,pending_price_id,pending_set_at")
    .eq("provider", "stripe")
    .eq("environment", env)
    .eq("provider_subscription_id", subscription.id)
    .maybeSingle();

  let savedUserId = userId as string | undefined;
  if (existing?.id) {
    // Ignore events older than the newest one already applied (out-of-order delivery).
    const prev = Number(existing.last_event_at) || 0;
    const next = Number(row.last_event_at) || 0;
    if (prev && next && next < prev) return;
    // A scheduled Monthly/Annual switch is cleared once it happened or was removed.
    const { pendingSwitchAfterEvent } = await import("@/lib/plan-switch.server");
    const clearSwitch =
      pendingSwitchAfterEvent(existing, { priceId: row.price_id, hasSchedule: Boolean(subscription.schedule), created: eventCreated }) === "clear";
    const { error } = await supabase
      .from("subscriptions")
      .update(clearSwitch ? { ...row, pending_price_id: null, pending_change_at: null, pending_set_at: null } : row)
      .eq("id", existing.id);
    if (error) throw new Error(`Subscription update failed: ${error.message}`);
    savedUserId = existing.user_id;
  } else {
    if (!userId) {
      console.error("Stripe subscription without userId metadata:", subscription.id);
      return;
    }
    const { data: owner, error: ownerError } = await supabase.from("profiles").select("id").eq("id", userId).maybeSingle();
    if (ownerError) throw new Error(ownerError.message);
    if (!owner) return;
    // A Lifetime member is never moved back onto a renewing membership by a late event.
    const { data: held, error: heldError } = await supabase.from("subscriptions")
      .select("price_id,status").eq("user_id", userId).eq("provider", "stripe").maybeSingle();
    if (heldError) throw new Error(heldError.message);
    if (held?.status === "active" && planOfPriceId(held.price_id) === "lifetime") return;
    // A member has one Stripe row; replace an older one (e.g. after a cancelled plan).
    const { error: insertError } = await supabase
      .from("subscriptions")
      .upsert({ ...row, user_id: userId, pending_price_id: null, pending_change_at: null, pending_set_at: null }, { onConflict: "user_id,provider" });
    if (insertError) throw new Error(`Subscription save failed: ${insertError.message}`);
  }

  if (["active", "trialing"].includes(subscription.status) && savedUserId) {
    const { sendFirstPremiumWelcome } = await import("@/lib/premium-welcome.server");
    await sendFirstPremiumWelcome({ db: supabase, userId: savedUserId });
  }

  // Tell the owner about every newly created paying membership.
  if (!existing?.id && ["active", "trialing"].includes(subscription.status) && savedUserId) {
    try {
      const { data: prof } = await supabase
        .from("profiles")
        .select("email,display_name")
        .eq("id", savedUserId)
        .maybeSingle();
      const { notifyAdmins } = await import("@/lib/admin-alert.server");
      await notifyAdmins({
        kind: "Payment",
        title: env === "live" ? "New Premium member" : "New Premium member (test payment)",
        details: `${prof?.display_name ? prof.display_name + ", " : ""}${prof?.email ?? savedUserId} started a ${planNotice(planOfPriceId(priceIdOf(subscription.items?.data?.[0])) ?? "monthly", subscription.items?.data?.[0]?.price?.unit_amount)}.`,
        link: "https://smartygym.com/admin",
        dedupeKey: `new-premium-${subscription.id}`,
      });
    } catch {
      /* alerts never block payments */
    }
  }
}

async function markCanceled(subscription: any, env: StripeEnv, eventCreated?: number) {
  const supabase = await db();
  const { data: existing, error: readError } = await supabase.from("subscriptions")
    .select("id,last_event_at").eq("provider", "stripe")
    .eq("provider_subscription_id", subscription.id).eq("environment", env).maybeSingle();
  if (readError) throw new Error(readError.message);
  if (!existing || (eventCreated && Number(existing.last_event_at) > eventCreated)) return;
  const { error } = await supabase
    .from("subscriptions")
    .update({ status: "canceled", last_event_at: eventCreated ?? null, updated_at: new Date().toISOString() })
    .eq("id", existing.id);
  if (error) throw new Error(error.message);
}

async function handleWebhook(req: Request, env: StripeEnv) {
  const event = (await verifyWebhook(req, env)) as CancellationEvent;

  // Each Stripe event is applied once, even if Stripe delivers it again.
  if (event.id) {
    const { data: seen } = await (await db())
      .from("stripe_events")
      .select("id")
      .eq("id", event.id)
      .maybeSingle();
    if (seen) return;
  }
  await applyEvent(event, env);
  const { notifySubscriptionCancellation } = await import("@/lib/subscription-cancellation.server");
  await notifySubscriptionCancellation(await db(), event, env);
  // Recorded only after it was applied, so a failed event is retried by Stripe.
  if (event.id) {
    const { error } = await (await db()).from("stripe_events").upsert({ id: event.id, type: event.type });
    if (error) throw new Error(error.message);
  }
}

async function applyEvent(
  event: { id?: string; type: string; created?: number; data: { object: any } },
  env: StripeEnv,
) {

  switch (event.type) {
    case "customer.subscription.created":
    case "customer.subscription.updated":
      await upsertSubscription(event.data.object, env, event.created);
      break;
    case "customer.subscription.deleted":
      await markCanceled(event.data.object, env, event.created);
      break;
    case "invoice.payment_failed": {
      const invoice = event.data.object;
      const { notifyPaymentFailure } = await import("@/lib/payment-failure.server");
      await notifyPaymentFailure({
        db: await db(),
        subscriptionId:
          typeof invoice.subscription === "string"
            ? invoice.subscription
            : invoice.subscription?.id ??
              invoice.parent?.subscription_details?.subscription ??
              null,
        invoiceId: invoice.id ?? null,
        amountDue: invoice.amount_due ?? null,
        currency: invoice.currency ?? null,
        attemptCount: invoice.attempt_count ?? null,
        nextAttempt: invoice.next_payment_attempt ?? null,
        final: !invoice.next_payment_attempt,
      });
      break;
    }
    case "customer.subscription.paused":
      await upsertSubscription(event.data.object, env, event.created);
      break;
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const { fulfillGift } = await import("@/lib/gifts/service.server");
      await fulfillGift(await db(), event.data.object, env);
      const { fulfillLifetimeMembership } = await import("@/lib/lifetime-membership.server");
      await fulfillLifetimeMembership(await db(), event.data.object, env, event.created);
      break;
    }
    case "checkout.session.expired": {
      const session = event.data.object;
      if (session.metadata?.kind === "smarty_gift") {
        await (await db()).from("smarty_gifts").update({ status: "released" })
          .eq("id", session.metadata.giftId).eq("checkout_session_id", session.id).eq("environment", env).eq("status", "pending");
      }
      break;
    }
    case "checkout.session.async_payment_failed": {
      const session = event.data.object;
      if (session.metadata?.kind === "smarty_gift") {
        await (await db()).from("smarty_gifts").update({ status: "released" })
          .eq("id", session.metadata.giftId).eq("checkout_session_id", session.id).eq("environment", env).eq("status", "pending");
      }
      break;
    }
    case "charge.refunded": {
      const charge = event.data.object;
      if (charge.refunded && typeof charge.payment_intent === "string") {
        const { error } = await (await db()).from("smarty_gifts").update({ status: "refunded", reminders_stopped: true, next_reminder_at: null, premium_ends_at: new Date().toISOString() }).eq("payment_intent_id", charge.payment_intent).eq("environment", env).in("status", ["paid", "claimed"]);
        if (error) throw new Error(error.message);
        const { refundLifetimeMembership } = await import("@/lib/lifetime-membership.server");
        await refundLifetimeMembership(await db(), charge.payment_intent, env);
      }
      break;
    }
    case "invoice.paid": {
      // Subscription state is kept current by the customer.subscription.* events.
      // Partner share of every paid invoice (first month and each renewal).
      const { recordPartnerCommission } = await import("@/lib/partners/ledger.server");
      await recordPartnerCommission(await db(), event.data.object, env);
      break;
    }

    default:
      console.log("Unhandled payments event:", event.type);
  }
}

export const Route = createFileRoute("/api/public/payments/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const rawEnv = new URL(request.url).searchParams.get("env");
        if (rawEnv !== "sandbox" && rawEnv !== "live") {
          console.error("Payments webhook with invalid env:", rawEnv);
          return Response.json({ received: true, ignored: "invalid env" });
        }
        try {
          await handleWebhook(request, rawEnv);
          return Response.json({ received: true });
        } catch (e) {
          console.error("Payments webhook error:", e);
          return new Response("Webhook error", { status: 400 });
        }
      },
    },
  },
});
