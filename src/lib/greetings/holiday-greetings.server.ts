import type { SupabaseClient } from "@supabase/supabase-js";
import {
  GREETINGS,
  GREETING_DEFAULT_HOUR,
  firstNameOf,
  greetingDueKey,
  greetingParagraphs,
  greetingWindowOpen,
  type GreetingKey,
} from "@/lib/greetings/holiday-greetings";

type DB = SupabaseClient;
export type GreetingEmail = { to: string; subject: string; html: string };
export type GreetingSend = (items: GreetingEmail[], idempotencyKey: string) => Promise<void>;

const SITE_URL = "https://smartygym.com";
/** Members handled per 5-minute check; the rest follow on the next check. */
const PER_RUN = 300;
const CHUNK = 50;
const CONCURRENCY = 10;
const BUDGET_MS = 3000;
const GATEWAY_URL = "https://connector-gateway.lovable.dev/resend";
const FROM = "SMARTYGYM <no-reply@smartygym.com>";

export interface GreetingRunResult {
  inbox: number;
  emails: number;
  remaining: number;
  failures: string[];
}

type Profile = { id: string; email: string | null; display_name: string | null; timezone: string | null };

async function readAll<T>(page: (from: number, to: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error) throw new Error(error.message);
    const chunk = (data as T[] | null) ?? [];
    rows.push(...chunk);
    if (chunk.length < 1000) break;
  }
  return rows;
}

/**
 * Sends one seasonal greeting to every account (Premium, free, expired or
 * cancelled) at the configured hour of the day in that member's own timezone.
 * There is no member opt-out. Inbox and email are tracked separately per
 * member and year, so a retry finishes what is missing and never repeats.
 */
export async function runHolidayGreeting(
  db: DB,
  key: GreetingKey,
  opts: { now?: Date; hour?: number; lines?: string[] | null; send?: GreetingSend } = {},
): Promise<GreetingRunResult> {
  const now = opts.now ?? new Date();
  const empty: GreetingRunResult = { inbox: 0, emails: 0, remaining: 0, failures: [] };
  if (!greetingWindowOpen(key, now)) return empty;

  const hour = opts.hour ?? GREETING_DEFAULT_HOUR;
  const def = GREETINGS[key];
  const profiles = await readAll<Profile>((from, to) =>
    db.from("profiles").select("id,email,display_name,timezone").order("id").range(from, to),
  );
  const due = profiles
    .map((p) => ({ ...p, dedupe: greetingDueKey(key, now, p.timezone, hour) }))
    .filter((p): p is Profile & { dedupe: string } => p.dedupe !== null);
  if (!due.length) return empty;

  const keys = [...new Set(due.map((p) => p.dedupe))];
  const inboxRows = await readAll<{ user_id: string; dedupe_key: string }>((from, to) =>
    db.from("notifications").select("user_id,dedupe_key").in("dedupe_key", keys).order("user_id").range(from, to),
  );
  const emailRows = await readAll<{ user_id: string; dedupe_key: string; state: string }>((from, to) =>
    db.from("broadcast_email_sends").select("user_id,dedupe_key,state").in("dedupe_key", keys).order("user_id").range(from, to),
  );
  const inboxDone = new Set(inboxRows.map((r) => `${r.user_id}|${r.dedupe_key}`));
  const emailDone = new Set(emailRows.filter((r) => r.state === "sent").map((r) => `${r.user_id}|${r.dedupe_key}`));

  const pending = due.filter(
    (p) => !inboxDone.has(`${p.id}|${p.dedupe}`) || (Boolean(p.email) && !emailDone.has(`${p.id}|${p.dedupe}`)),
  );
  const slice = pending.slice(0, PER_RUN);
  if (!slice.length) return empty;

  // Inbox first: a member still missing the inbox message is never held back by failed emails.
  slice.sort((x, y) => Number(inboxDone.has(`${x.id}|${x.dedupe}`)) - Number(inboxDone.has(`${y.id}|${y.dedupe}`)));

  const paragraphs = greetingParagraphs(key, opts.lines);
  const body = paragraphs.join("\n\n");
  const send = opts.send ?? resendBatch;
  const { broadcastEmailHtml } = await import("@/lib/broadcast-email.server");
  const started = Date.now();

  let inbox = 0;
  let emails = 0;
  let unfinished = pending.length;
  const failures: string[] = [];

  for (let i = 0; i < slice.length; i += CHUNK) {
    // The scheduler's caller waits only a few seconds: stop early, the next check continues.
    if (i > 0 && Date.now() - started > BUDGET_MS) break;
    const chunk = slice.slice(i, i + CHUNK);
    const failed = new Set<string>();

    // 1. Inbox message, then the phone notification for exactly the members who just got it.
    const needInbox = chunk.filter((p) => !inboxDone.has(`${p.id}|${p.dedupe}`));
    const fresh: string[] = [];
    for (let j = 0; j < needInbox.length; j += CONCURRENCY) {
      await Promise.all(
        needInbox.slice(j, j + CONCURRENCY).map(async (p) => {
          const { error } = await db
            .from("notifications")
            .insert({ user_id: p.id, kind: "greeting", title: def.title, body, dedupe_key: p.dedupe } as never);
          if (!error) fresh.push(p.id);
          else if ((error as { code?: string }).code !== "23505") {
            failed.add(p.id);
            failures.push(`${p.id.slice(0, 8)}: ${error.message}`);
          }
        }),
      );
    }
    inbox += fresh.length;
    if (fresh.length) {
      const { sendPushToUsers } = await import("@/lib/push-notify.server");
      await sendPushToUsers(db, fresh, { title: def.title, body: def.preview, path: "/inbox", tag: key });
    }

    // 2. Matching email, one provider call per chunk, each member with their own name.
    const needEmail = chunk.filter((p) => p.email && !emailDone.has(`${p.id}|${p.dedupe}`));
    for (const dedupe of [...new Set(needEmail.map((p) => p.dedupe))]) {
      const group = needEmail.filter((p) => p.dedupe === dedupe);
      const ids = group.map((p) => p.id);
      try {
        const { error: markErr } = await db
          .from("broadcast_email_sends")
          .upsert(ids.map((id) => ({ user_id: id, dedupe_key: dedupe, state: "sending" })) as never, {
            onConflict: "user_id,dedupe_key",
            ignoreDuplicates: true,
          });
        if (markErr) throw new Error(markErr.message);
        await send(
          group.map((p) => ({
            to: p.email as string,
            subject: def.subject,
            html: broadcastEmailHtml({
              dedupeKey: dedupe,
              subject: def.subject,
              heading: def.heading(firstNameOf(p.display_name)),
              body,
              buttonLabel: def.buttonLabel,
              buttonHref: `${SITE_URL}${def.buttonPath}`,
            }),
          })),
          `${dedupe}:${ids[0]}:${ids.length}`,
        );
        const { error: doneErr } = await db
          .from("broadcast_email_sends")
          .update({ state: "sent", sent_at: new Date().toISOString() } as never)
          .eq("dedupe_key", dedupe)
          .in("user_id", ids);
        if (doneErr) throw new Error(doneErr.message);
        emails += ids.length;
      } catch (e) {
        for (const id of ids) failed.add(id);
        failures.push(`${ids.length} email(s): ${e instanceof Error ? e.message : "error"}`);
      }
    }
    unfinished -= chunk.filter((p) => !failed.has(p.id)).length;
  }

  return { inbox, emails, remaining: unfinished, failures };
}

/** One provider call for a group of personal emails; a repeat with the same key is ignored by the provider. */
export const resendBatch: GreetingSend = async (items, idempotencyKey) => {
  const apiKey = process.env["LOVABLE_API_KEY"];
  const resendKey = process.env["RESEND_API_KEY"];
  if (!apiKey || !resendKey) throw new Error("Email sending is not configured");
  const res = await fetch(`${GATEWAY_URL}/emails/batch`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      "X-Connection-Api-Key": resendKey,
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify(items.map((x) => ({ from: FROM, to: [x.to], subject: x.subject, html: x.html }))),
  });
  if (!res.ok) throw new Error(`Resend request failed [${res.status}]: ${await res.text()}`);
  const result = (await res.json().catch(() => null)) as { message?: string } | null;
  if (result?.message) throw new Error(`Resend request failed: ${result.message}`);
};
