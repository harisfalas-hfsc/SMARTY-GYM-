import type { SupabaseClient } from "@supabase/supabase-js";
import { planNotice, planOfPriceId, planRenews } from "@/lib/membership-plans";

type DB = SupabaseClient;

/**
 * Inserts a notification, ignoring duplicates via the (user_id, dedupe_key) unique index.
 * Returns true when a new row was created.
 */
export async function notifyOnce(
  db: DB,
  row: { userId: string; kind: string; title: string; body: string; dedupeKey: string },
): Promise<boolean> {
  const { error } = await db.from("notifications").insert({
    user_id: row.userId,
    kind: row.kind,
    title: row.title,
    body: row.body,
    dedupe_key: row.dedupeKey,
  } as never);
  if (!error) return true;
  // 23505 = unique violation (already sent)
  if ((error as { code?: string }).code === "23505") return false;
  throw new Error(error.message);
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

const DAY_MS = 86_400_000;

export interface RenewalRow {
  user_id: string;
  current_period_end: string | null;
  price_id: string | null;
  amount_cents: number | null;
  /** Monthly or Annual the member moves to at this renewal, when a switch is scheduled. */
  pending_price_id?: string | null;
}

export interface RenewalReminder {
  stage: "3d" | "1d";
  title: string;
  body: string;
  when: string;
  membership: string;
  dedupeKey: string;
}

/**
 * The reminder a renewing membership is due right now, or null. Three days
 * before the renewal and again the day before; a Lifetime membership never
 * renews, so it never gets one. The wording names the price the member pays.
 */
export function renewalReminderFor(row: RenewalRow, now: number): RenewalReminder | null {
  if (!row.current_period_end) return null;
  const plan = planOfPriceId(row.price_id) ?? "monthly";
  if (!planRenews(plan)) return null;
  const end = new Date(row.current_period_end).getTime();
  if (Number.isNaN(end)) return null;
  const msLeft = end - now;
  if (msLeft < 0 || msLeft > 3 * DAY_MS) return null;
  const when = formatDate(row.current_period_end);
  const next = planOfPriceId(row.pending_price_id);
  if (next && planRenews(next) && next !== plan) {
    // A scheduled switch: the member is charged the new membership's price on that day.
    const membership = planNotice(next);
    const tomorrow = msLeft <= DAY_MS;
    return {
      stage: tomorrow ? "1d" : "3d",
      title: tomorrow ? "Your membership renews tomorrow" : "Your membership renews in 3 days",
      body: `As you asked, your membership switches to the ${membership} on ${when}. Your card on file will be charged automatically on that day. If you'd like to keep your current membership or update your card, you can do it any time from My account.`,
      when,
      membership,
      dedupeKey: `renew-${tomorrow ? "1d" : "3d"}:${row.current_period_end}`,
    };
  }
  const membership = planNotice(plan, row.amount_cents);
  if (msLeft <= DAY_MS) {
    return {
      stage: "1d",
      title: "Your membership renews tomorrow",
      body: `Your ${membership} renews on ${when}. Nothing to do: your card on file will be charged automatically. If you'd like to update your card or stop the renewal, you can do it any time from My account.`,
      when,
      membership,
      dedupeKey: `renew-1d:${row.current_period_end}`,
    };
  }
  return {
    stage: "3d",
    title: "Your membership renews in 3 days",
    body: `A friendly heads-up: your ${membership} renews on ${when}. No action is needed. If your card has changed, you can update it in My account so the renewal goes through smoothly.`,
    when,
    membership,
    dedupeKey: `renew-3d:${row.current_period_end}`,
  };
}

/**
 * Sends "renews in 3 days" and "renews tomorrow" reminders for memberships that
 * are set to auto-renew: an inbox message, a push and an email, once per
 * billing period each. Safe to run on every scheduler tick.
 */
export async function runRenewalReminders(db: DB): Promise<number> {
  const now = Date.now();
  const horizon = new Date(now + 3 * DAY_MS).toISOString();

  // Read every matching member, 1,000 at a time, with no upper cap.
  const rows: RenewalRow[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db
      .from("subscriptions")
      .select("user_id,current_period_end,status,cancel_at_period_end,price_id,amount_cents,pending_price_id")
      .eq("provider", "stripe")
      .in("status", ["active", "trialing"])
      .eq("cancel_at_period_end", false)
      .not("current_period_end", "is", null)
      .lte("current_period_end", horizon)
      .gte("current_period_end", new Date(now).toISOString())
      .order("user_id")
      .range(from, from + 999);
    if (error) throw new Error(error.message);
    const page = (data ?? []) as RenewalRow[];
    rows.push(...page);
    if (page.length < 1000) break;
  }
  let sent = 0;

  for (const row of rows) {
    const reminder = renewalReminderFor(row, now);
    if (!reminder) continue;
    const created = await notifyOnce(db, {
      userId: row.user_id,
      kind: "billing",
      title: reminder.title,
      body: reminder.body,
      dedupeKey: reminder.dedupeKey,
    });
    if (!created) continue;
    sent += 1;

    try {
      const { sendPushToUsers } = await import("@/lib/push-notify.server");
      await sendPushToUsers(db, [row.user_id], {
        title: reminder.title,
        body: reminder.body,
        path: "/account",
        tag: reminder.dedupeKey,
      });
    } catch (e) {
      console.error("[renewal-reminders] push failed:", e);
    }

    try {
      const { data: profile } = await db
        .from("profiles")
        .select("email,display_name")
        .eq("id", row.user_id)
        .maybeSingle();
      const email = (profile as { email?: string | null } | null)?.email;
      if (email) {
        const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
        await sendTemplateEmail("membership-renewal", email, {
          templateData: {
            name: (profile as { display_name?: string | null } | null)?.display_name ?? undefined,
            membership: reminder.membership,
            when: reminder.when,
            tomorrow: reminder.stage === "1d",
            manageUrl: "https://smartygym.com/account",
          },
          idempotencyKey: `${reminder.dedupeKey}:${row.user_id}`,
        });
      }
    } catch (e) {
      console.error("[renewal-reminders] email failed:", e);
    }
  }

  return sent;
}
