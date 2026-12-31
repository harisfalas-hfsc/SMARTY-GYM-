import { loadRemote } from "@/lib/remote-data";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { signOutAndClearDevice } from "@/lib/sign-out";
import { useAuth } from "@/hooks/useAuth";
import {
  LogOut,
  Mail,
  User,
  ClipboardList,
  Trash2,
  CreditCard,
  ExternalLink,
  Crown,
  Zap,
} from "lucide-react";
import { DailyCoachingSettings } from "@/components/DailyCoachingSettings";
import { getMyAccessState } from "@/lib/access.functions";
import { deleteMyAccount } from "@/lib/account.functions";
import { deleteAccountWarnings } from "@/lib/delete-account-warning";
import {
  getMyMembership,
  createPortalSession,
  setMembershipCancellation,
  scheduleMembershipSwitch,
  cancelMembershipSwitch,
  type MyMembership,
} from "@/utils/payments.functions";
import { getStripeEnvironment, paymentsConfigured } from "@/lib/stripe";
import { MEMBERSHIP_PLANS, MEMBERSHIP_PRICE_SUMMARY as PRICE_SUMMARY, planPriceLabel } from "@/lib/membership-plans";
import { formatDateLong } from "@/lib/date-format";
import { switchNotice, switchTargetFor } from "@/lib/plan-switch";
import { AppConfirmDialog } from "@/components/ui/app-dialog";
import { useFreeAccessMode } from "@/hooks/useFreeAccessMode";
import { MembershipCheckoutDialog } from "@/components/MembershipCheckoutDialog";
import { toast } from "sonner";
import { PageHeader } from "@/components/PageHeader";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { SignInDetails } from "@/components/account/SignInDetails";

export const Route = createFileRoute("/_authenticated/account")({
  head: () => ({
    meta: [
      { title: "My account — SmartyGym" },
      {
        name: "description",
        content: "Manage your SmartyGym account, profile details and sign-in.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "My account — SMARTYGYM" },
      { property: "og:description", content: "Manage your SMARTYGYM account, profile and notification preferences." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Account,
});

function Account() {
  const { user, displayName } = useAuth();
  const [count, setCount] = useState<number | null>(null);
  const [premium, setPremium] = useState<boolean | null>(null);
  const [quota, setQuota] = useState<{ used: number; limit: number; unlimited: boolean } | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const { freeAccessMode } = useFreeAccessMode();
  const [membership, setMembership] = useState<MyMembership | null>(null);
  const [portalBusy, setPortalBusy] = useState(false);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [lifetimeOpen, setLifetimeOpen] = useState(false);
  const [switchOpen, setSwitchOpen] = useState(false);
  const [switchBusy, setSwitchBusy] = useState(false);


  const refresh = useCallback(async () => {
    try {
      const access = await loadRemote("account:access", () => getMyAccessState(), user?.id);
      setPremium(access.premium);
      setQuota({ used: access.generationsUsedToday, limit: access.generationsLimit, unlimited: access.generationsUnlimited });
    } catch {
      setPremium(false);
    }
  }, [user?.id]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const refreshMembership = useCallback(async () => {
    if (freeAccessMode) return;
    try {
      setMembership(await getMyMembership());
    } catch {
      setMembership(null);
    }
  }, [freeAccessMode]);

  useEffect(() => {
    void refreshMembership();
  }, [refreshMembership, user?.id]);

  async function openPortal() {
    setPortalBusy(true);
    try {
      const result = await createPortalSession({
        data: { returnUrl: `${window.location.origin}/account`, environment: getStripeEnvironment() },
      });
      if ("error" in result) throw new Error(result.error);
      window.open(result.url, "_blank", "noopener");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not open the billing portal");
    } finally {
      setPortalBusy(false);
    }
  }

  async function toggleCancellation(cancel: boolean) {
    setCancelBusy(true);
    try {
      const result = await setMembershipCancellation({
        data: { cancel, environment: getStripeEnvironment() },
      });
      if ("error" in result) throw new Error(result.error);
      toast.success(
        cancel
          ? "Membership will end at the end of your billing period."
          : "Membership renewal restored.",
      );
      await Promise.all([refresh(), refreshMembership()]);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not update your membership");
    } finally {
      setCancelBusy(false);
    }
  }

  async function scheduleSwitch() {
    const target = switchTargetFor(membership?.plan ?? null);
    if (!target) return;
    setSwitchBusy(true);
    try {
      const result = await scheduleMembershipSwitch({ data: { target, environment: getStripeEnvironment() } });
      if ("error" in result) throw new Error(result.error);
      toast.success(switchNotice(target, formatDateLong(new Date(result.changeAt))));
      setSwitchOpen(false);
      await refreshMembership();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not schedule the switch");
    } finally {
      setSwitchBusy(false);
    }
  }

  async function undoSwitch() {
    setSwitchBusy(true);
    try {
      const result = await cancelMembershipSwitch({ data: { environment: getStripeEnvironment() } });
      if ("error" in result) throw new Error(result.error);
      toast.success("Switch cancelled. Your membership stays as it is.");
      await refreshMembership();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not cancel the switch");
    } finally {
      setSwitchBusy(false);
    }
  }

  const switchTarget = switchTargetFor(membership?.plan ?? null);
  const pendingPlan = membership?.pendingPlan ?? null;
  const pendingLabel = membership?.pendingChangeAt ? formatDateLong(new Date(membership.pendingChangeAt)) : null;
  const canSwitch =
    premium === true &&
    Boolean(membership?.hasBilling) &&
    Boolean(switchTarget) &&
    (membership?.status === "active" || membership?.status === "trialing");

  const renewLabel = membership?.currentPeriodEnd
    ? formatDateLong(new Date(membership.currentPeriodEnd))
    : null;

  useEffect(() => {
    (async () => {
      if (!user?.id) return;
      const c = await loadRemote("account:workout-count", async () => {
        const { count, error } = await supabase
          .from("workouts")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id);
        if (error) throw new Error(error.message);
        return count ?? 0;
      }, user?.id).catch(() => 0);
      setCount(c);
    })();
  }, [user?.id]);

  const deleteWarnings = deleteAccountWarnings({
    premium: premium === true,
    plan: membership?.plan ?? null,
    isAdmin: membership?.isAdmin === true,
  });

  async function removeAccount() {
    setDeleteBusy(true);
    try {
      const result = await deleteMyAccount({ data: { confirm: confirmText.trim() } });
      if ("error" in result) throw new Error(result.error);
      await signOutAndClearDevice(user?.id, user?.email);
      window.location.href = "/";
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not delete your account");
      setDeleteBusy(false);
    }
  }


  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-12 lg:max-w-7xl lg:px-10 lg:py-16 xl:max-w-[1440px]">
      <PageHeader
        className="mb-2"
        eyebrow="SmartyGym"
        title="My account"
        subtitle="Your personal details and preferences."
      />

      <section className="app-card mt-6 p-5">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary/10 text-primary">
            <User className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="font-bold">{displayName ?? "Athlete"}</p>
            <p className="truncate text-sm text-muted-foreground">{user?.email}</p>
          </div>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <Button asChild variant="secondary" className="h-12 rounded-2xl border border-coach-line">
            <Link to="/profile">
              <ClipboardList className="mr-2 h-4 w-4" /> Training profile
            </Link>
          </Button>
          <Button asChild variant="secondary" className="h-12 rounded-2xl border border-coach-line">
            <Link to="/logbook" search={{ filter: "all" as const, view: "list" as const }}>
              Logbook{count !== null ? ` (${count})` : ""}
            </Link>
          </Button>
        </div>
      </section>

      <DailyCoachingSettings premium={premium === true} />

      {freeAccessMode || !paymentsConfigured() ? null : (
        <section className="app-card mt-4 p-5">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary/10 text-primary">
              <Crown className="h-5 w-5" />
            </span>
            <div>
              <p className="font-bold">Subscription</p>
              <p className="text-sm text-muted-foreground">
                {membership?.plan
                  ? `SmartyGym ${MEMBERSHIP_PLANS[membership.plan].name} · ${planPriceLabel(membership.plan, membership.amountCents)}`
                  : PRICE_SUMMARY}
              </p>
            </div>
          </div>

          {membership?.isAdmin ? (
            <p className="mt-3 inline-flex rounded-full border border-primary px-3 py-1 text-xs font-bold text-primary">Administrator</p>
          ) : membership?.provider === "admin_grant" ? (
            <p className="mt-3 inline-flex rounded-full border border-primary px-3 py-1 text-xs font-bold text-primary">Complimentary member</p>
          ) : null}
          <p className="mt-3 text-sm text-muted-foreground">
            {premium === null
              ? "Checking your membership…"
              : membership?.isAdmin
                ? "You are an administrator — full access to everything, no payment needed."
              : premium
                ? membership?.provider === "admin_grant"
                  ? `Complimentary access from SMARTYGYM${renewLabel ? ` — active until ${renewLabel}` : ""}. No payment and no automatic renewal.`
                  : membership?.provider === "smarty_gift"
                  ? `Your Smarty Gift Premium lasts${renewLabel ? ` until ${renewLabel}` : " for 30 days"}. No automatic renewal. Afterwards, continue for ${PRICE_SUMMARY} if you choose.`
                  : membership?.plan === "lifetime"
                  ? "Lifetime member. Everything is yours forever, with every future workout and update. Nothing more to pay."
                  : membership?.cancelAtPeriodEnd
                  ? `Your membership is active but set to end${renewLabel ? ` on ${renewLabel}` : ""}. You keep full access until then.`
                  : pendingPlan
                  ? `${switchNotice(pendingPlan, pendingLabel ?? renewLabel)} You keep full access the whole time.`
                  : `Your membership renews automatically every ${membership?.plan === "annual" ? "year" : "month"}${renewLabel ? `, next payment on ${renewLabel}` : ""}. Cancel anytime.`
                : membership?.provider && membership.currentPeriodEnd
                  ? `Your ${membership.provider === "admin_grant" ? "complimentary membership" : membership.provider === "smarty_gift" ? "Smarty Gift" : "membership"} ended on ${formatDateLong(new Date(membership.currentPeriodEnd))}. Subscribe to continue with full access.`
                  : "You don't have an active membership yet. Subscribe to unlock Smarty Coach, Workout of the Day and your full history."}
          </p>

          {!membership?.isAdmin && membership?.provider === "smarty_gift" && (
            <Button asChild className="mt-4 h-12 rounded-2xl">
              <Link to="/pricing">Explore Premium memberships</Link>
            </Button>
          )}

          {premium ? (
            <p className="mt-2 flex items-start gap-2 text-sm text-muted-foreground">
              <Zap className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              {quota?.unlimited || membership?.isAdmin
                ? "Unlimited Smarty Coach workout generations, plus your Workout of the Day."
                : quota
                  ? `Includes ${quota.limit} Smarty Coach workout generations per day, plus your Workout of the Day. ${Math.max(0, quota.limit - quota.used)} left today.`
                  : "Checking your daily Coach allowance…"}
            </p>
          ) : null}

          {premium && membership?.hasBilling ? (
            <div className="mt-4">
              <Button
                variant="secondary"
                className="h-12 w-full rounded-2xl sm:w-auto"
                disabled={cancelBusy}
                onClick={() => void toggleCancellation(!membership?.cancelAtPeriodEnd)}
              >
                {cancelBusy
                  ? "Saving…"
                  : membership?.cancelAtPeriodEnd
                    ? "Resume membership"
                    : "Cancel membership"}
              </Button>
            </div>
          ) : null}

          {canSwitch && switchTarget ? (
            <div className="mt-5 border-t border-border pt-4">
              <p className="font-bold">Change membership</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {pendingPlan
                  ? `Switch to ${MEMBERSHIP_PLANS[pendingPlan].name} is scheduled${pendingLabel ? ` for ${pendingLabel}` : ""}.`
                  : membership?.cancelAtPeriodEnd
                    ? "Resume your membership to switch between Monthly and Annual. You can still move to Lifetime now."
                    : `Switching to ${MEMBERSHIP_PLANS[switchTarget].name} starts when your paid ${membership?.plan === "annual" ? "year" : "month"} ends${renewLabel ? `, on ${renewLabel}` : ""}. Nothing is charged today.`}
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {pendingPlan ? (
                  <Button variant="secondary" className="h-12 rounded-2xl" disabled={switchBusy} onClick={() => void undoSwitch()}>
                    {switchBusy ? "Saving…" : `Keep ${membership?.plan ? MEMBERSHIP_PLANS[membership.plan].name : "current membership"}`}
                  </Button>
                ) : membership?.cancelAtPeriodEnd ? null : (
                  <Button variant="secondary" className="h-12 rounded-2xl" disabled={switchBusy} onClick={() => setSwitchOpen(true)}>
                    Switch to {MEMBERSHIP_PLANS[switchTarget].name} · {planPriceLabel(switchTarget)}
                  </Button>
                )}
                <Button className="h-12 rounded-2xl" onClick={() => setLifetimeOpen(true)}>
                  Switch to Lifetime · {MEMBERSHIP_PLANS.lifetime.price} once
                </Button>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Lifetime starts the moment you pay and your renewals stop automatically. Days left on your current
                membership are not refunded.
              </p>
              <AppConfirmDialog
                open={switchOpen}
                onOpenChange={setSwitchOpen}
                title={`Switch to ${MEMBERSHIP_PLANS[switchTarget].name}?`}
                description={`Your ${membership?.plan ? MEMBERSHIP_PLANS[membership.plan].name : "current"} membership stays active until ${renewLabel ?? "the end of your paid period"}. On that day your card is charged ${planPriceLabel(switchTarget)} and your ${MEMBERSHIP_PLANS[switchTarget].name} membership begins. Nothing is charged today, and you can cancel the switch any time before then.`}
                confirmLabel={`Switch to ${MEMBERSHIP_PLANS[switchTarget].name}`}
                cancelLabel="Not now"
                busy={switchBusy}
                onConfirm={scheduleSwitch}
              />
              <MembershipCheckoutDialog open={lifetimeOpen} onOpenChange={setLifetimeOpen} plan="lifetime" />
            </div>
          ) : null}
        </section>
      )}



      <section className="app-card mt-4 p-5">
        <p className="font-bold">Need a hand?</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Everything in SmartyGym is free for members.
        </p>
        <Button asChild variant="secondary" className="mt-4 h-12 rounded-2xl">
          <Link to="/contact">
            <Mail className="mr-2 h-4 w-4" /> Contact support
          </Link>
        </Button>
      </section>


      {freeAccessMode || !paymentsConfigured() ? null : (
        <section className="app-card mt-4 p-5">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary/10 text-primary">
              <CreditCard className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="font-bold">Manage my membership</p>
              <p className="text-sm text-muted-foreground">
                {membership?.isAdmin
                  ? "Administrator account — nothing to pay or manage."
                  : membership?.provider === "smarty_gift"
                  ? premium
                    ? `Your Smarty Gift lasts until ${renewLabel}. No card on file and no automatic renewal.`
                    : `Your Smarty Gift ended on ${renewLabel}. Explore Monthly, Annual or Lifetime to continue.`
                  : premium && membership?.provider === "admin_grant"
                  ? `Complimentary member — active until ${renewLabel ?? "—"}. No card on file.`
                  : premium && membership?.plan === "lifetime"
                  ? "Lifetime member. Paid once, no renewals and nothing to manage."
                  : membership?.status === "past_due" || membership?.status === "unpaid"
                  ? "A payment did not go through. Update your card or pay the open invoice to keep your membership."
                  : membership?.cancelAtPeriodEnd && membership?.currentPeriodEnd
                    ? `Your membership ends on ${new Date(membership.currentPeriodEnd).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}.`
                    : membership?.status === "active" || membership?.status === "trialing"
                      ? membership?.currentPeriodEnd
                        ? `Active — renews on ${new Date(membership.currentPeriodEnd).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}.`
                        : "Your membership is active."
                      : `${PRICE_SUMMARY}.`}
              </p>
            </div>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {membership?.hasBilling ? (
              <Button
                variant="secondary"
                className="h-12 rounded-2xl"
                disabled={portalBusy}
                onClick={() => void openPortal()}
              >
                <ExternalLink className="mr-2 h-4 w-4" />
                {portalBusy ? "Opening…" : "Update card, invoices & cancel"}
              </Button>
            ) : null}
            {membership?.isAdmin ||
            (premium && !membership?.hasBilling) ||
            membership?.status === "active" ||
            membership?.status === "trialing" ||
            membership?.status === "past_due" ||
            membership?.status === "paused" ? null : (
              <Button className="h-12 rounded-2xl" onClick={() => setCheckoutOpen(true)}>
                <CreditCard className="mr-2 h-4 w-4" />
                {membership?.hasBilling ? "Pay & restart membership" : "Subscribe"}
              </Button>
            )}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            In the billing portal you can update your card, settle an unpaid invoice, download your
            receipts or cancel your renewal. Deleting your account cancels your membership
            automatically.
          </p>
          <MembershipCheckoutDialog open={checkoutOpen} onOpenChange={setCheckoutOpen} />
        </section>
      )}

      <SignInDetails email={user?.email} />

      <section className="app-card mt-4 p-5">
        <p className="font-bold">Delete account</p>
        <p className="mt-1 text-sm text-muted-foreground">
          This permanently removes your profile, workouts, logbook and notifications.
        </p>
        <ul className="mt-3 space-y-1.5 rounded-xl border border-destructive/40 px-3 py-2.5 text-sm text-foreground" data-testid="delete-warnings">
          {deleteWarnings.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" className="mt-5 h-12 w-full rounded-2xl text-destructive">
              <Trash2 className="mr-2 h-4 w-4" /> Delete my account
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="rounded-2xl">
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account?</AlertDialogTitle>
              <AlertDialogDescription>
                {deleteWarnings[0]} This cannot be undone. Type DELETE to confirm.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <Input
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE"
              className="h-12 rounded-2xl"
            />
            <AlertDialogFooter>
              <AlertDialogCancel className="h-12 rounded-2xl">Keep my account</AlertDialogCancel>
              <AlertDialogAction
                className="h-12 rounded-2xl"
                disabled={deleteBusy || confirmText.trim() !== "DELETE"}
                onClick={(e) => {
                  e.preventDefault();
                  void removeAccount();
                }}
              >
                {deleteBusy ? "Deleting…" : "Delete permanently"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </section>

      <Button
        variant="ghost"
        className="mt-6 h-12 w-full rounded-2xl text-destructive"
        onClick={async () => {
          await signOutAndClearDevice(user?.id, user?.email);
          window.location.href = "/";
        }}
      >
        <LogOut className="mr-2 h-4 w-4" /> Sign out
      </Button>
    </div>
  );
}
