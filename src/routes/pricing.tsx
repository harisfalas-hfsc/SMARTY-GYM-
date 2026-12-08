import { useState } from "react";
import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { MembershipCheckoutDialog } from "@/components/MembershipCheckoutDialog";
import { SmartyCard, SmartyPill } from "@/components/SmartyCard";
import { PageHeader } from "@/components/PageHeader";
import pageHeroImage from "@/assets/premium-membership-card.jpg";
import { cn } from "@/lib/utils";
import {
  MEMBERSHIP_PLANS,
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
      { title: "Pricing: SmartyGym €9.99/month or €69.99/year" },
      {
        name: "description",
        content:
          "SmartyGym membership: €9.99 per month or €69.99 per year for more than 600 Smarty Workouts, Workout of the Day, Create Your Own Workout, your personal Smarty Coach, Smarty Rituals and Check-ins, the full exercise library, Logbook and progress, Smarty Tools and blog articles.",
      },

      { property: "og:title", content: "SmartyGym Pricing: €9.99/month or €69.99/year" },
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
                "Every SmartyGym membership, monthly or annual, includes more than 600 Smarty Workouts, Workout of the Day, Create Your Own Workout, your personal Smarty Coach, Smarty Rituals and Check-ins, the full exercise library, Logbook and progress, Smarty Tools and blog articles.",
              brand: { "@id": "https://smartygym.com/#organization" },
              category: "Fitness subscription",
              image: "https://smartygym.com/og-social.jpg",
              offers: [
                {
                  "@type": "Offer",
                  name: "Monthly membership",
                  price: "9.99",
                  priceCurrency: "EUR",
                  availability: "https://schema.org/InStock",
                  url: "https://smartygym.com/pricing",
                  category: "subscription",
                  priceSpecification: {
                    "@type": "UnitPriceSpecification",
                    price: "9.99",
                    priceCurrency: "EUR",
                    billingIncrement: 1,
                    unitCode: "MON",
                  },
                },
                {
                  "@type": "Offer",
                  name: "Annual membership",
                  price: "69.99",
                  priceCurrency: "EUR",
                  availability: "https://schema.org/InStock",
                  url: "https://smartygym.com/pricing",
                  category: "subscription",
                  priceSpecification: {
                    "@type": "UnitPriceSpecification",
                    price: "69.99",
                    priceCurrency: "EUR",
                    billingIncrement: 1,
                    unitCode: "ANN",
                  },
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

const INCLUDES: { icon: string; label: string }[] = [
  { icon: "🏋️", label: "More than 600 Smarty Workouts" },
  { icon: "📅", label: "Workout of the Day" },
  { icon: "🛠️", label: "Create Your Own Workout" },
  { icon: "🧠", label: "Your personal Smarty Coach" },
  { icon: "☀️", label: "Smarty Rituals and Check-ins" },
  { icon: "📚", label: "Full exercise library" },
  { icon: "📓", label: "Logbook and progress" },
  { icon: "⏱️", label: "Smarty Tools" },
  { icon: "📰", label: "Blog articles" },
];

const PLAN_ORDER: MembershipPlan[] = ["monthly", "annual"];

function PricingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [shown, setShown] = useState<MembershipPlan>("annual");
  const [checkoutPlan, setCheckoutPlan] = useState<MembershipPlan | null>(null);
  const saving = annualSavingPercent();
  const perMonth = `€${(annualMonthlyEquivalentCents() / 100).toFixed(2)}`;
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-12 lg:max-w-7xl lg:px-10 lg:py-16 xl:max-w-[1440px]">
      <PageHeader image={pageHeroImage}
        eyebrow="Pricing"
        title={
          <>
            Two memberships
            <br />
            <span className="text-primary">Everything included</span>
          </>
        }
        subtitle="Train with Smarty Coach every day. Pay monthly or yearly, with no add-ons and no upsells."
      />

      <div
        role="tablist"
        aria-label="Membership"
        className="mb-4 grid grid-cols-2 gap-1 rounded-full border border-coach-line p-1 lg:hidden"
      >
        {PLAN_ORDER.map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={shown === key}
            onClick={() => setShown(key)}
            className={cn(
              "min-w-0 truncate rounded-full px-3 py-2 text-sm font-bold transition-colors",
              shown === key ? "bg-primary text-primary-foreground" : "text-muted-foreground",
            )}
          >
            {key === "annual" ? `Annual · Save ${saving}%` : "Monthly"}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {PLAN_ORDER.map((key) => {
          const p = MEMBERSHIP_PLANS[key];
          const annual = key === "annual";
          return (
            <div key={key} className={cn(shown === key ? "block" : "hidden", "lg:block")}>
              <SmartyCard
                tone="pink"
                className="h-full"
                eyebrow={annual ? `Annual membership · Save ${saving}%` : "Monthly membership"}
                eyebrowIcon="👑"
                title={p.price}
                accent={`per ${p.period}.`}
                description={
                  annual
                    ? `Just ${perMonth} per month, billed once a year at ${p.price}. Cancel anytime.`
                    : "Complete flexibility, billed every month. Cancel anytime."
                }
              >
                <div>
                  <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-foreground">
                    Your membership includes
                  </h3>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {INCLUDES.map((it) => (
                      <SmartyPill tone="pink" key={it.label} icon={it.icon}>
                        {it.label}
                      </SmartyPill>
                    ))}
                  </div>
                </div>

                <div className="mt-6">
                  <Button
                    size="lg"
                    className="w-full sm:w-auto"
                    onClick={() => {
                      if (user) setCheckoutPlan(key);
                      else void navigate({ to: "/auth", search: { mode: "signup" } });
                    }}
                  >
                    Subscribe {p.name} · {p.price} / {p.period}
                  </Button>
                </div>
              </SmartyCard>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button asChild size="lg" variant="outline">
          <Link to="/how-it-works">How it works</Link>
        </Button>
        <p className="text-xs text-muted-foreground">
          Flow: create your account → complete the mandatory Training Profile → activate Premium → choose Workout of the Day or create a workout.
        </p>
      </div>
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
