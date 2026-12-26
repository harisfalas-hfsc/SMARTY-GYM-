import { useState } from "react";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { MembershipCheckoutDialog } from "@/components/MembershipCheckoutDialog";
import { ArrowRight, Check, Crown, ShieldCheck } from "lucide-react";
import { iconTone } from "@/lib/icon-tone";
import { PageHeader } from "@/components/PageHeader";
import { cn } from "@/lib/utils";
import {
  MEMBERSHIP_PLANS,
  PLAN_ORDER,
  type MembershipPlan,
  annualMonthlyEquivalentCents,
  annualSavingPercent,
} from "@/lib/membership-plans";

export const Route = createFileRoute("/pricing")({
  // While Global Free Access Mode is ON there is no purchase path at all:
  // the pricing page itself must not exist for visitors.
  beforeLoad: async () => {
    let free = false;
    try {
      const { getFreeAccessMode } = await import("@/lib/free-access.functions");
      free = (await getFreeAccessMode()).freeAccessMode;
    } catch {
      free = false;
    }
    if (free) throw redirect({ to: "/" });
  },
  head: () => ({
    meta: [
      { title: "Pricing: SmartyGym €6.99/month, €49.99/year or €119.99 Lifetime" },
      {
        name: "description",
        content:
          "SmartyGym membership: €6.99 per month, €49.99 per year or €119.99 once for Lifetime access. More than 600 Smarty Workouts, Workout of the Day, Create Your Own Workout, your personal Smarty Coach, Smarty Rituals and Check-ins, the full exercise library, Logbook and progress, Smarty Tools and blog articles.",
      },

      { property: "og:title", content: "SmartyGym Pricing: €6.99/month, €49.99/year or €119.99 Lifetime" },
      {
        property: "og:description",
        content: "More than 600 Smarty Workouts, Workout of the Day, Create Your Own Workout, your personal Smarty Coach, Smarty Rituals and Check-ins, the full exercise library, Logbook and progress, Smarty Tools and blog articles.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: "https://smartygym.com/pricing" },
    ],
    links: [{ rel: "canonical", href: "https://smartygym.com/pricing" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Product",
              name: "SmartyGym Subscription",
              description:
                "Every SmartyGym membership, monthly, annual or lifetime, includes more than 600 Smarty Workouts, Workout of the Day, Create Your Own Workout, your personal Smarty Coach, Smarty Rituals and Check-ins, the full exercise library, Logbook and progress, Smarty Tools and blog articles.",
              brand: { "@id": "https://smartygym.com/#organization" },
              category: "Fitness subscription",
              image: "https://smartygym.com/og-social.jpg",
              offers: [
                {
                  "@type": "Offer",
                  name: "Monthly membership",
                  price: "6.99",
                  priceCurrency: "EUR",
                  availability: "https://schema.org/InStock",
                  url: "https://smartygym.com/pricing",
                  category: "subscription",
                  priceSpecification: {
                    "@type": "UnitPriceSpecification",
                    price: "6.99",
                    priceCurrency: "EUR",
                    billingIncrement: 1,
                    unitCode: "MON",
                  },
                },
                {
                  "@type": "Offer",
                  name: "Annual membership",
                  price: "49.99",
                  priceCurrency: "EUR",
                  availability: "https://schema.org/InStock",
                  url: "https://smartygym.com/pricing",
                  category: "subscription",
                  priceSpecification: {
                    "@type": "UnitPriceSpecification",
                    price: "49.99",
                    priceCurrency: "EUR",
                    billingIncrement: 1,
                    unitCode: "ANN",
                  },
                },
                {
                  "@type": "Offer",
                  name: "Lifetime membership",
                  description: "One payment for lifetime access to everything, including all future workouts and updates. No renewals.",
                  price: "119.99",
                  priceCurrency: "EUR",
                  availability: "https://schema.org/InStock",
                  url: "https://smartygym.com/pricing",
                },
              ],
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: "https://smartygym.com/" },
                { "@type": "ListItem", position: 2, name: "Pricing", item: "https://smartygym.com/pricing" },
              ],
            },
          ],
        }),
      },
    ],
  }),

  component: PricingPage,
});

const INCLUDES: { icon: string; label: string; identity: string }[] = [
  { icon: "🏋️", label: "More than 600 Smarty Workouts", identity: "workouts" },
  { icon: "📅", label: "Workout of the Day", identity: "wod" },
  { icon: "🛠️", label: "Create Your Own Workout", identity: "create" },
  { icon: "🧠", label: "Your personal Smarty Coach", identity: "coach" },
  { icon: "☀️", label: "Smarty Rituals and Check-ins", identity: "ritual" },
  { icon: "📚", label: "Full exercise library", identity: "library" },
  { icon: "📓", label: "Logbook and progress", identity: "logbook" },
  { icon: "⏱️", label: "Smarty Tools", identity: "tools" },
  { icon: "📰", label: "Blog articles", identity: "blog" },
];

const LIFETIME_POINTS = [
  "One payment, never billed again",
  "Everything included, forever",
  "Every future workout, feature and update",
];

function PricingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [shown, setShown] = useState<MembershipPlan>("annual");
  const [checkoutPlan, setCheckoutPlan] = useState<MembershipPlan | null>(null);
  const saving = annualSavingPercent();
  const selectedPlan = MEMBERSHIP_PLANS[shown];
  const perMonth = `€${(annualMonthlyEquivalentCents() / 100).toFixed(2)}`;
  const tabNote: Record<MembershipPlan, string> = {
    monthly: "Flexible",
    annual: `Save ${saving}%`,
    lifetime: "Pay once",
  };
  const priceNote: Record<MembershipPlan, string> = {
    monthly: "Complete flexibility, billed every month.",
    annual: `Just ${perMonth} per month, billed once a year at ${selectedPlan.price}.`,
    lifetime: "One payment. Yours for life, with no renewals.",
  };
  const highlight: Record<MembershipPlan, string> = {
    monthly: "Your next chapter starts here.",
    annual: `A full year of training. Save ${saving}%.`,
    lifetime: "Pay once. Train forever.",
  };
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-12 lg:max-w-7xl lg:px-10 lg:py-16 xl:max-w-[1440px]">
      <PageHeader eyebrow="Pricing"
        title={
          <>
            Three memberships
            <br />
            <span className="text-primary">Everything included</span>
          </>
        }
        subtitle="Train with Smarty Coach every day. Pay monthly, yearly or once for life, with no add-ons and no upsells."
      />

      <section className="app-card pricing-membership relative w-full overflow-hidden p-4 sm:p-8 lg:p-10" data-plan={shown} aria-label="SmartyGym membership">
        <div className="mb-6 flex items-center justify-center gap-2 text-sm font-bold text-foreground">
          <Crown className={cn("size-5", iconTone("membership"))} aria-hidden="true" />
          SmartyGym Premium
        </div>
        <div
          role="group"
          aria-label="Membership"
          className="mx-auto mb-8 grid max-w-md grid-cols-3 gap-1.5 rounded-3xl border border-border bg-muted p-1.5"
        >
          {PLAN_ORDER.map((key) => (
            <Button
              key={key}
              type="button"
              variant={shown === key ? "default" : "ghost"}
              aria-pressed={shown === key}
              onClick={() => setShown(key)}
              className={cn(
                "flex h-14 min-w-0 flex-col gap-0.5 rounded-[1.25rem] border px-1 leading-tight",
                shown === key ? "border-primary" : "border-foreground/25 bg-background text-foreground",
              )}
            >
              <span className="text-sm font-bold">{MEMBERSHIP_PLANS[key].name}</span>
              <span className="text-[11px] font-semibold opacity-80">{tabNote[key]}</span>
            </Button>
          ))}
        </div>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-10">
          <div className="pricing-price-area text-center lg:text-left" aria-live="polite" aria-atomic="true">
            <div className="mb-3 flex min-h-6 flex-wrap items-center justify-center gap-2 lg:justify-start">
              <p className="text-sm font-semibold text-muted-foreground">{selectedPlan.name} membership</p>
              {shown === "lifetime" ? <span className="pricing-value-badge rounded-full border px-2.5 py-1 text-xs font-bold">Best value</span> : null}
            </div>
            <div className="flex min-h-16 flex-wrap items-baseline justify-center gap-2 lg:justify-start">
              <span className="text-5xl font-extrabold text-foreground sm:text-6xl">{selectedPlan.price}</span>
              <span className="text-base text-muted-foreground">
                {shown === "lifetime" ? "one-time" : `/ ${selectedPlan.period}`}
              </span>
            </div>
            <p className="mt-4 min-h-12 text-sm leading-6 text-muted-foreground">
              {priceNote[shown]}
              <br />
              {shown === "lifetime" ? "Nothing to cancel, ever." : "Cancel anytime."}
            </p>
            <p className="mt-4 text-base font-semibold text-primary">{highlight[shown]}</p>
            {shown === "lifetime" ? (
              <ul className="mx-auto mt-4 grid w-fit gap-2 text-left lg:mx-0">
                {LIFETIME_POINTS.map((point) => (
                  <li key={point} className="flex items-start gap-2 text-sm font-medium text-foreground">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <div className="border-t border-border pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <h2 className="mb-4 text-base font-bold text-foreground">Everything included</h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              {INCLUDES.map((it) => (
                <li key={it.label} className="flex min-w-0 items-center gap-3 text-sm font-medium text-foreground">
                  <span className={cn("grid size-8 shrink-0 place-items-center rounded-md text-base", iconTone(it.identity))} aria-hidden="true">{it.icon}</span>
                  <span>{it.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-border pt-6">
          <Button
            size="lg"
            className="pricing-subscribe mx-auto flex h-auto min-h-14 w-full max-w-lg whitespace-normal px-4 py-3 text-base font-bold"
            onClick={() => {
              if (user) setCheckoutPlan(shown);
              else void navigate({ to: "/auth", search: { mode: "signup" } });
            }}
          >
            {shown === "lifetime"
              ? `Get Lifetime · ${selectedPlan.price} once`
              : `Subscribe ${selectedPlan.name} · ${selectedPlan.price} / ${selectedPlan.period}`}
            <ArrowRight aria-hidden="true" />
          </Button>
          <p className="mt-3 flex items-center justify-center gap-2 text-center text-xs text-muted-foreground">
            <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
            Secure payment. Same complete access with every membership.
          </p>
        </div>
      </section>

      <MembershipCheckoutDialog
        open={checkoutPlan !== null}
        onOpenChange={(o) => {
          if (!o) setCheckoutPlan(null);
        }}
        {...(checkoutPlan ? { plan: checkoutPlan } : {})}
      />
    </div>
  );
}
