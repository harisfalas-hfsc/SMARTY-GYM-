import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { PaymentTestModeBanner } from "@/components/PaymentTestModeBanner";
import { StripeEmbeddedCheckout } from "@/components/StripeEmbeddedCheckout";
import {
  MEMBERSHIP_PLANS,
  type MembershipPlan,
  annualMonthlyEquivalentCents,
  annualSavingPercent,
} from "@/lib/membership-plans";

/**
 * Inline membership checkout — never rendered while Free Access Mode is ON.
 * Without a `plan` the member first chooses Monthly, Annual or Lifetime.
 */
export function MembershipCheckoutDialog({
  open,
  onOpenChange,
  plan,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plan?: MembershipPlan;
}) {
  const [picked, setPicked] = useState<MembershipPlan | null>(null);
  useEffect(() => {
    if (!open) setPicked(null);
  }, [open]);
  const active = plan ?? picked;
  const perMonth = `€${(annualMonthlyEquivalentCents() / 100).toFixed(2)}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="mx-auto max-h-[88vh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-3xl p-4 sm:p-6">
        <DialogTitle className="text-base font-extrabold uppercase tracking-[0.14em] text-primary">
          {active ? `SmartyGym ${MEMBERSHIP_PLANS[active].name} membership` : "Choose your membership"}
        </DialogTitle>
        <PaymentTestModeBanner />
        {open && !active && (
          <div className="grid gap-3">
            <p className="text-sm text-muted-foreground">
              Every membership includes everything. Monthly and Annual can be cancelled anytime.
            </p>
            {(["annual", "monthly", "lifetime"] as const).map((key) => {
              const p = MEMBERSHIP_PLANS[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPicked(key)}
                  className="app-card grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4 text-left transition-colors hover:border-primary focus-visible:border-primary focus-visible:outline-hidden"
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-extrabold text-foreground">
                      {p.name}
                      {key === "annual" ? (
                        <span className="ml-2 rounded-full border border-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                          Save {annualSavingPercent()}%
                        </span>
                      ) : key === "lifetime" ? (
                        <span className="ml-2 rounded-full border border-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                          Pay once
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {key === "annual"
                        ? `Just ${perMonth} a month, billed once a year.`
                        : key === "lifetime"
                          ? "One payment. Everything forever, with all future updates."
                          : "Billed every month."}
                    </span>
                  </span>
                  <span className="shrink-0 text-right text-base font-extrabold text-foreground">
                    {p.price}
                    <span className="block text-[11px] font-normal text-muted-foreground">
                      {key === "lifetime" ? "one-time" : `per ${p.period}`}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
        {open && active && (
          <StripeEmbeddedCheckout
            key={active}
            priceId={MEMBERSHIP_PLANS[active].priceId}
            returnUrl={
              typeof window !== "undefined"
                ? `${window.location.origin}/checkout/return?session_id={CHECKOUT_SESSION_ID}`
                : undefined
            }
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
