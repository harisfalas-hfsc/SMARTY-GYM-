import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import Stripe from "stripe";
import {
  type StripeEnv,
  createStripeClient,
  getStripeErrorMessage,
} from "@/lib/stripe.server";
import { MEMBERSHIP_PLANS, type MembershipPlan, planNotice, planOfPriceId } from "@/lib/membership-plans";
import { type SwitchTarget, planSwitchBlocker } from "@/lib/plan-switch";
import { giftMembershipStatus } from "@/lib/gifts/expiry";

type CheckoutSessionResult = { clientSecret: string } | { error: string };
type PortalSessionResult = { url: string } | { error: string };

/**
 * Finds (or creates) the Stripe customer that carries this user's id in
 * metadata, so later reads can resolve it via Stripe's Search API.
 */
async function resolveOrCreateCustomer(
  stripe: Stripe,
  options: { email?: string; userId?: string },
): Promise<string> {
  if (options.userId && !/^[a-zA-Z0-9_-]+$/.test(options.userId)) {
    throw new Error("Invalid userId");
  }
  if (options.userId) {
    const found = await stripe.customers.search({
      query: `metadata['userId']:'${options.userId}'`,
      limit: 1,
    });
    if (found.data.length && found.data[0]) return found.data[0].id;
  }
  if (options.email) {
    const existing = await stripe.customers.list({ email: options.email, limit: 1 });
    const customer = existing.data[0];
    if (customer) {
      if (options.userId && customer.metadata?.["userId"] !== options.userId) {
        await stripe.customers.update(customer.id, {
          metadata: { ...customer.metadata, userId: options.userId },
        });
      }
      return customer.id;
    }
  }
  const created = await stripe.customers.create({
    ...(options.email && { email: options.email }),
    ...(options.userId && { metadata: { userId: options.userId } }),
  });
  return created.id;
}

/** Creates an embedded checkout session for the signed-in member. */
export const createCheckoutSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { priceId: string; returnUrl: string; environment: StripeEnv }) => {
    if (!/^[a-zA-Z0-9_-]+$/.test(data.priceId)) throw new Error("Invalid priceId");
    return data;
  })
  .handler(async ({ data, context }): Promise<CheckoutSessionResult> => {
    try {
      const { isFreeAccessMode } = await import("@/lib/free-access.server");
      if (await isFreeAccessMode()) {
        return {
          error: "All content is currently free for signed-in members. No purchase is required.",
        };
      }

      const wanted = planOfPriceId(data.priceId);
      if (!wanted) return { error: "This membership is not available." };

      // Never open a second membership while one is still running or retrying a payment.
      // The one exception: a Monthly or Annual member may move to Lifetime, which stops the renewal.
      const { data: current } = await context.supabase
        .from("subscriptions")
        .select("status,current_period_end,price_id")
        .eq("user_id", context.userId)
        .eq("environment", data.environment)
        .in("status", ["active", "trialing", "past_due", "paused"])
        .limit(1)
        .maybeSingle();
      if (current && planOfPriceId(current.price_id) === "lifetime") {
        return { error: "You already have a Lifetime membership. Nothing more to pay." };
      }
      if (current && wanted !== "lifetime") {
        return {
          error:
            current.status === "past_due" || current.status === "paused"
              ? "Your membership is waiting for a payment. Use “Update card, invoices & cancel” in My account to pay it — no new membership is needed."
              : "You already have an active membership. To switch between Monthly and Annual, open My account.",
        };
      }

      const stripe = createStripeClient(data.environment);
      const prices = await stripe.prices.list({ lookup_keys: [data.priceId] });
      const stripePrice = prices.data[0];
      if (!stripePrice) throw new Error("Price not found");
      const isRecurring = stripePrice.type === "recurring";

      const {
        data: { user },
      } = await context.supabase.auth.getUser();

      const customerId = await resolveOrCreateCustomer(stripe, {
        email: user?.email ?? undefined,
        userId: context.userId,
      });

      // Partner attribution travels on the Stripe subscription as metadata.
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: referral } = await (supabaseAdmin as any)
        .from("partner_referrals").select("code,partner_id").eq("user_id", context.userId).maybeSingle();
      const refMeta: Record<string, string> = referral
        ? { referral_code: String(referral.code), partner_id: String(referral.partner_id) }
        : {};

      let productDescription: string | undefined;
      if (!isRecurring) {
        const productId =
          typeof stripePrice.product === "string" ? stripePrice.product : stripePrice.product.id;
        const product = await stripe.products.retrieve(productId);
        productDescription = (product as Stripe.Product).name;
      }
      const lifetime = wanted === "lifetime" && !isRecurring;
      if (wanted === "lifetime" && isRecurring) throw new Error("Lifetime membership is not set up as a one-time payment.");
      if (lifetime) productDescription = planNotice("lifetime");
      const { LIFETIME_KIND } = await import("@/lib/lifetime-membership.server");
      const kindMeta: Record<string, string> = lifetime ? { kind: LIFETIME_KIND } : {};

      const session = await stripe.checkout.sessions.create({
        line_items: [{ price: stripePrice.id, quantity: 1 }],
        mode: isRecurring ? "subscription" : "payment",
        ui_mode: "embedded_page",
        return_url: data.returnUrl,
        customer: customerId,
        ...(!isRecurring && {
          payment_intent_data: { description: productDescription, metadata: { userId: context.userId, ...kindMeta } },
        }),
        metadata: { userId: context.userId, managed_payments: "false", ...refMeta, ...kindMeta },
        ...(isRecurring && {
          subscription_data: { metadata: { userId: context.userId, ...refMeta } },
        }),
      } as Stripe.Checkout.SessionCreateParams);

      return { clientSecret: session.client_secret ?? "" };
    } catch (error) {
      return { error: getStripeErrorMessage(error) };
    }
  });

/** Opens the Stripe billing portal so members can manage or cancel their plan. */
export const createPortalSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { returnUrl?: string; environment: StripeEnv }) => data)
  .handler(async ({ data, context }): Promise<PortalSessionResult> => {
    const { data: sub } = await context.supabase
      .from("subscriptions")
      .select("provider_customer_id")
      .eq("user_id", context.userId)
      .eq("environment", data.environment)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const customerId = (sub as { provider_customer_id?: string } | null)?.provider_customer_id;
    if (!customerId) return { error: "No membership found for this account." };

    try {
      const stripe = createStripeClient(data.environment);
      const portal = await stripe.billingPortal.sessions.create({
        customer: customerId,
        ...(data.returnUrl && { return_url: data.returnUrl }),
      });
      return { url: portal.url };
    } catch (error) {
      return { error: getStripeErrorMessage(error) };
    }
  });

export type MyMembership = {
  hasBilling: boolean;
  status: string | null;
  provider: string | null;
  cancelAtPeriodEnd: boolean;
  currentPeriodEnd: string | null;
  isAdmin?: boolean;
  /** Monthly, Annual or Lifetime, for a paid membership; null otherwise. */
  plan: MembershipPlan | null;
  /** What this member actually pays, in cents; null when unknown. */
  amountCents: number | null;
  /** Monthly or Annual the member will move to at the end of the paid period; null when none. */
  pendingPlan?: SwitchTarget | null;
  pendingChangeAt?: string | null;
};

/** The signed-in member's own membership record, used by the account page. */
export const getMyMembership = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<MyMembership> => {
    const { data: adminRow } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .maybeSingle();
    const isAdmin = Boolean(adminRow);
    const { data } = await context.supabase
      .from("subscriptions")
      .select("provider,status,cancel_at_period_end,current_period_end,provider_customer_id,price_id,amount_cents,pending_price_id,pending_change_at")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const { data: gift, error: giftError } = await context.supabase.from("smarty_gifts").select("premium_ends_at")
      .eq("recipient_id", context.userId).eq("environment", "live").eq("status", "claimed")
      .order("premium_ends_at", {ascending:false}).limit(1).maybeSingle();
    if (giftError) throw new Error(giftError.message);
    const liveSubscription = data && ["active", "trialing", "past_due"].includes(data.status) && (!data.current_period_end || Date.parse(data.current_period_end) > Date.now());
    if (gift?.premium_ends_at && !liveSubscription) return { hasBilling: false, status: giftMembershipStatus(gift.premium_ends_at), provider: "smarty_gift", cancelAtPeriodEnd: false, currentPeriodEnd: gift.premium_ends_at, isAdmin, plan: null, amountCents: null };

    const row = data as
      | {
          provider?: string | null;
          status?: string | null;
          cancel_at_period_end?: boolean | null;
          current_period_end?: string | null;
          provider_customer_id?: string | null;
          price_id?: string | null;
          amount_cents?: number | null;
          pending_price_id?: string | null;
          pending_change_at?: string | null;
        }
      | null;

    const plan = row?.provider === "stripe" ? (planOfPriceId(row?.price_id) ?? "monthly") : null;
    const pending = plan && plan !== "lifetime" ? planOfPriceId(row?.pending_price_id) : null;
    return {
      // Lifetime has nothing to renew, cancel or update.
      hasBilling: Boolean(row?.provider_customer_id && row?.provider === "stripe" && plan !== "lifetime"),
      status: row?.status ?? null,
      provider: row?.provider ?? null,
      cancelAtPeriodEnd: Boolean(row?.cancel_at_period_end),
      currentPeriodEnd: row?.current_period_end ?? null,
      isAdmin,
      plan,
      amountCents: row?.amount_cents ?? null,
      pendingPlan: pending === "monthly" || pending === "annual" ? (pending === plan ? null : pending) : null,
      pendingChangeAt: row?.pending_change_at ?? null,
    };
  });

/**
 * Turns the automatic renewal of the member's own membership off (cancel at the
 * end of the paid period) or back on. Same behaviour as the sister app.
 */
export const setMembershipCancellation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { cancel: boolean; environment: StripeEnv }) => data)
  .handler(async ({ data, context }): Promise<{ ok: true } | { error: string }> => {
    const { isFreeAccessMode, FREE_ACCESS_BLOCK } = await import("@/lib/free-access.server");
    if (await isFreeAccessMode()) {
      throw new Response(JSON.stringify(FREE_ACCESS_BLOCK), {
        status: 403,
        headers: { "content-type": "application/json" },
      });
    }

    const { data: row } = await context.supabase
      .from("subscriptions")
      .select("provider_subscription_id")
      .eq("user_id", context.userId)
      .eq("environment", data.environment)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const subId = (row as { provider_subscription_id?: string | null } | null)
      ?.provider_subscription_id;
    if (!subId) return { error: "No active membership found" };

    try {
      const stripe = createStripeClient(data.environment);
      if (data.cancel) {
        // A membership that is ending cannot also be waiting to switch.
        const { releasePlanSwitch, savePendingSwitch } = await import("@/lib/plan-switch.server");
        if (await releasePlanSwitch(stripe, subId)) {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          await savePendingSwitch(supabaseAdmin, subId, null);
        }
      }
      await stripe.subscriptions.update(subId, { cancel_at_period_end: data.cancel });
      return { ok: true };
    } catch (error) {
      return { error: getStripeErrorMessage(error) };
    }
  });

type OwnSubscription = {
  provider_subscription_id: string | null;
  status: string | null;
  cancel_at_period_end: boolean | null;
  price_id: string | null;
  pending_price_id: string | null;
};

async function ownSubscription(supabase: any, userId: string, environment: StripeEnv): Promise<OwnSubscription | null> {
  const { data, error } = await supabase
    .from("subscriptions")
    .select("provider_subscription_id,status,cancel_at_period_end,price_id,pending_price_id")
    .eq("user_id", userId)
    .eq("provider", "stripe")
    .eq("environment", environment)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as OwnSubscription | null) ?? null;
}

/**
 * Schedules the member's own move between Monthly and Annual. Nothing is
 * charged now: the membership they paid for runs to its last day, then the new
 * one starts and is charged in full.
 */
export const scheduleMembershipSwitch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { target: SwitchTarget; environment: StripeEnv }) => {
    if (data.target !== "monthly" && data.target !== "annual") throw new Error("Invalid membership");
    if (data.environment !== "sandbox" && data.environment !== "live") throw new Error("Invalid environment");
    return data;
  })
  .handler(async ({ data, context }): Promise<{ ok: true; changeAt: string } | { error: string }> => {
    const { isFreeAccessMode } = await import("@/lib/free-access.server");
    if (await isFreeAccessMode()) return { error: "All content is currently free for signed-in members." };

    const row = await ownSubscription(context.supabase, context.userId, data.environment);
    const blocker = planSwitchBlocker(
      {
        plan: row?.provider_subscription_id ? planOfPriceId(row.price_id) ?? "monthly" : null,
        status: row?.status ?? null,
        cancelAtPeriodEnd: Boolean(row?.cancel_at_period_end),
      },
      data.target,
    );
    if (blocker) return { error: blocker };
    const subId = row?.provider_subscription_id;
    if (!subId) return { error: "No active membership found" };

    try {
      const stripe = createStripeClient(data.environment);
      const { schedulePlanSwitch, savePendingSwitch } = await import("@/lib/plan-switch.server");
      const { changeAt } = await schedulePlanSwitch(stripe, subId, data.target);
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      await savePendingSwitch(supabaseAdmin, subId, { target: data.target, changeAt });
      return { ok: true, changeAt };
    } catch (error) {
      return { error: getStripeErrorMessage(error) };
    }
  });

/** Removes the member's own scheduled switch, so they stay on the membership they have now. */
export const cancelMembershipSwitch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { environment: StripeEnv }) => {
    if (data.environment !== "sandbox" && data.environment !== "live") throw new Error("Invalid environment");
    return data;
  })
  .handler(async ({ data, context }): Promise<{ ok: true } | { error: string }> => {
    const row = await ownSubscription(context.supabase, context.userId, data.environment);
    const subId = row?.provider_subscription_id;
    if (!subId || planOfPriceId(row?.price_id) === "lifetime") return { error: "No scheduled change found" };
    try {
      const stripe = createStripeClient(data.environment);
      const { releasePlanSwitch, savePendingSwitch } = await import("@/lib/plan-switch.server");
      await releasePlanSwitch(stripe, subId);
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      await savePendingSwitch(supabaseAdmin, subId, null);
      return { ok: true };
    } catch (error) {
      return { error: getStripeErrorMessage(error) };
    }
  });
