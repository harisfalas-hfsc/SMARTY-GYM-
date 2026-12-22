import { useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useFreeAccessMode } from "@/hooks/useFreeAccessMode";
import { MembershipCheckoutDialog } from "@/components/MembershipCheckoutDialog";
import { BrandText } from "@/components/BrandText";
import { MEMBERSHIP_PLANS, annualMonthlyEquivalentCents } from "@/lib/membership-plans";

/**
 * Shown when a signed-in athlete without an active membership tries to use a
 * members-only action (generating a workout, subscribing to WOD).
 *
 * Never rendered when Global Free Access Mode is on: in that mode the server
 * reports `premium: true` for every signed-in user, so callers never open it.
 */
export function MembershipRequiredDialog({
  open,
  onOpenChange,
  title = "Your workout is one step away",
  description = "Smarty Coach builds every session around your profile, your equipment and how you feel today — and remembers what worked. Membership unlocks unlimited coaching, the Workout of the Day and the full community.",
  label = "Members only",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  label?: string;
}) {
  const { freeAccessMode } = useFreeAccessMode();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  // Hard safety net: never show paid copy while Free Access Mode is on.
  if (freeAccessMode) return null;
  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="mx-auto max-h-[80vh] w-[calc(100%-2.5rem)] max-w-md overflow-y-auto rounded-3xl p-5 sm:p-6">
        <DialogTitle className="flex items-center gap-2 text-base font-extrabold uppercase tracking-[0.14em] text-primary">
          <Sparkles className="h-5 w-5" /> {label}
        </DialogTitle>

        <p className="text-sm font-bold text-foreground">{title}</p>
        <p className="text-sm text-muted-foreground"><BrandText text={description} /></p>

        <div className="rounded-2xl border border-coach-line bg-primary/5 p-4 text-center">
          <p className="text-sm font-extrabold text-foreground">{MEMBERSHIP_PLANS.monthly.price} / month or {MEMBERSHIP_PLANS.annual.price} / year</p>
          <p className="text-xs text-muted-foreground">Annual works out at €{(annualMonthlyEquivalentCents() / 100).toFixed(2)} a month. Cancel anytime.</p>
          <p className="mt-1 text-xs font-semibold text-foreground">Or {MEMBERSHIP_PLANS.lifetime.price} once for Lifetime.</p>
        </div>

        <div className="grid gap-3 pt-1">
          <Button
            className="h-14 rounded-2xl text-base font-extrabold"
            onClick={() => {
              onOpenChange(false);
              setCheckoutOpen(true);
            }}
          >
            Subscribe now
          </Button>
          <Button
            variant="ghost"
            className="h-11 rounded-2xl"
            onClick={() => onOpenChange(false)}
          >
            Maybe later
          </Button>
        </div>
      </DialogContent>
    </Dialog>
    <MembershipCheckoutDialog open={checkoutOpen} onOpenChange={setCheckoutOpen} />
    </>
  );
}
