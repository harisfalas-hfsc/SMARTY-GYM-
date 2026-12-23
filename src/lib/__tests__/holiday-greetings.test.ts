import { describe, expect, it } from "vitest";
import {
  GREETINGS,
  greetingDueKey,
  greetingParagraphs,
  greetingWindowOpen,
} from "../greetings/holiday-greetings";
import { deviceTimezoneReplaces } from "../greetings/device-timezone";
import { runHolidayGreeting } from "../greetings/holiday-greetings.server";
import { CRON_JOB_BY_KEY } from "../cron/registry";

describe("holiday greetings timing", () => {
  it("Christmas is due at 09:00 on 25 December in the member's own time zone", () => {
    // 07:00 UTC = 09:00 Cyprus, 02:00 New York
    const cyprusNine = new Date("2026-12-25T07:00:00Z");
    expect(greetingDueKey("christmas-greeting", cyprusNine, "Europe/Athens", 9)).toBe("christmas-greeting:2026");
    expect(greetingDueKey("christmas-greeting", cyprusNine, "America/New_York", 9)).toBeNull();
    expect(greetingDueKey("christmas-greeting", new Date("2026-12-25T06:55:00Z"), "Europe/Athens", 9)).toBeNull();
    // 14:00 UTC = 09:00 New York
    expect(greetingDueKey("christmas-greeting", new Date("2026-12-25T14:00:00Z"), "America/New_York", 9)).toBe("christmas-greeting:2026");
  });

  it("New Year is due at 09:00 on 1 January and belongs to the new year", () => {
    expect(greetingDueKey("new-year-greeting", new Date("2027-01-01T07:00:00Z"), "Europe/Athens", 9)).toBe("new-year-greeting:2027");
    // Still 31 December in New York
    expect(greetingDueKey("new-year-greeting", new Date("2027-01-01T03:00:00Z"), "America/New_York", 9)).toBeNull();
    // Sydney is 11 hours ahead: 09:00 there is 22:00 UTC the day before
    expect(greetingDueKey("new-year-greeting", new Date("2026-12-31T22:00:00Z"), "Australia/Sydney", 9)).toBe("new-year-greeting:2027");
  });

  it("is never due on any other day, and not after the day has ended", () => {
    expect(greetingDueKey("christmas-greeting", new Date("2026-12-24T12:00:00Z"), "Europe/Athens", 9)).toBeNull();
    expect(greetingDueKey("christmas-greeting", new Date("2026-12-26T07:00:00Z"), "Europe/Athens", 9)).toBeNull();
    expect(greetingWindowOpen("christmas-greeting", new Date("2026-12-23T07:30:00Z"))).toBe(false);
    expect(greetingWindowOpen("christmas-greeting", new Date("2026-12-25T07:00:00Z"))).toBe(true);
    expect(greetingWindowOpen("new-year-greeting", new Date("2026-12-31T22:00:00Z"))).toBe(true);
  });

  it("a member with no saved or an unknown time zone gets Cyprus time", () => {
    const at = new Date("2026-12-25T07:00:00Z");
    expect(greetingDueKey("christmas-greeting", at, null, 9)).toBe("christmas-greeting:2026");
    expect(greetingDueKey("christmas-greeting", at, "Not/AZone", 9)).toBe("christmas-greeting:2026");
  });

  it("uses the admin's own paragraphs when set, otherwise the standard message", () => {
    expect(greetingParagraphs("christmas-greeting", [])).toEqual(GREETINGS["christmas-greeting"].paragraphs);
    expect(greetingParagraphs("christmas-greeting", ["  My words  ", ""])).toEqual(["My words"]);
  });

  it("both greetings default to 09:00 and are sent in the inbox and by email", () => {
    for (const key of ["christmas-greeting", "new-year-greeting"] as const) {
      const job = CRON_JOB_BY_KEY[key]!;
      expect(job.defaults).toMatchObject({ enabled: true, hour: 9 });
      expect(job.channels).toEqual(["member-email", "in-app"]);
    }
  });
});

describe("device time zone", () => {
  it("replaces only the untouched default, never a zone the member chose", () => {
    expect(deviceTimezoneReplaces("Europe/Athens", "America/New_York")).toBe(true);
    expect(deviceTimezoneReplaces("Europe/London", "America/New_York")).toBe(false);
    expect(deviceTimezoneReplaces("Europe/Athens", "Europe/Athens")).toBe(false);
    expect(deviceTimezoneReplaces("Europe/Athens", "Not/AZone")).toBe(false);
    expect(deviceTimezoneReplaces("Europe/Athens", "UTC")).toBe(false);
  });
});

/** Minimal in-memory stand-in for the three tables the greeting touches. */
function fakeDb(profiles: { id: string; email: string | null; display_name: string | null; timezone: string | null }[]) {
  const notifications: { user_id: string; dedupe_key: string; title: string; body: string; kind: string }[] = [];
  const sends: { user_id: string; dedupe_key: string; state: string }[] = [];
  const page = (rows: unknown[]) => {
    const q = {
      in: (_c: string, keys: string[]) => page((rows as { dedupe_key: string }[]).filter((r) => keys.includes(r.dedupe_key))),
      order: () => q,
      range: (from: number, to: number) => Promise.resolve({ data: rows.slice(from, to + 1), error: null }),
    };
    return q;
  };
  const db = {
    from(table: string) {
      if (table === "profiles") return { select: () => page(profiles) };
      if (table === "notifications")
        return {
          select: () => page(notifications),
          insert: (row: (typeof notifications)[number]) => {
            if (notifications.some((n) => n.user_id === row.user_id && n.dedupe_key === row.dedupe_key))
              return Promise.resolve({ error: { code: "23505", message: "duplicate" } });
            notifications.push(row);
            return Promise.resolve({ error: null });
          },
        };
      if (table === "push_subscriptions") return { select: () => ({ in: () => Promise.resolve({ data: [] }) }) };
      return {
        select: () => page(sends),
        upsert: (rows: (typeof sends)[number][]) => {
          for (const row of rows)
            if (!sends.some((s) => s.user_id === row.user_id && s.dedupe_key === row.dedupe_key)) sends.push({ ...row });
          return Promise.resolve({ error: null });
        },
        update: (patch: { state: string }) => ({
          eq: (_c: string, key: string) => ({
            in: (_c2: string, ids: string[]) => {
              for (const s of sends) if (ids.includes(s.user_id) && s.dedupe_key === key) s.state = patch.state;
              return Promise.resolve({ error: null });
            },
          }),
        }),
      };
    },
  };
  return { db: db as never, notifications, sends };
}

describe("holiday greeting delivery", () => {
  const people = [
    { id: "cy-premium-0000", email: "cy@example.com", display_name: "Maria Demo", timezone: "Europe/Athens" },
    { id: "us-free-00000000", email: "us@example.com", display_name: "John Demo", timezone: "America/New_York" },
    { id: "no-email-0000000", email: null, display_name: null, timezone: null },
  ];

  it("reaches every account once, each in its own morning, with matching inbox and email", async () => {
    const { db, notifications } = fakeDb(people);
    const mail: { to: string; subject: string; html: string }[] = [];
    const send = async (items: { to: string; subject: string; html: string }[]) => void mail.push(...items);

    // 09:00 Cyprus: Cyprus members only
    const first = await runHolidayGreeting(db, "christmas-greeting", { now: new Date("2026-12-25T07:00:00Z"), send });
    expect(first).toMatchObject({ inbox: 2, emails: 1, failures: [] });
    expect(mail.map((m) => m.to)).toEqual(["cy@example.com"]);
    expect(mail[0]?.subject).toBe("Merry Christmas from SmartyGym 🎄");
    expect(mail[0]?.html).toContain("Merry Christmas, Maria! 🎅🎄");
    expect(mail[0]?.html).toContain("Open SmartyGym");
    expect(mail[0]?.html.toLowerCase()).not.toContain("unsubscribe");
    expect(notifications[0]?.title).toBe("Merry Christmas from SmartyGym 🎅🎄");
    expect(notifications[0]?.body).toBe(GREETINGS["christmas-greeting"].paragraphs.join("\n\n"));

    // Five minutes later: nothing new
    const again = await runHolidayGreeting(db, "christmas-greeting", { now: new Date("2026-12-25T07:05:00Z"), send });
    expect(again).toMatchObject({ inbox: 0, emails: 0 });

    // 09:00 New York: the American member, nobody twice
    const later = await runHolidayGreeting(db, "christmas-greeting", { now: new Date("2026-12-25T14:00:00Z"), send });
    expect(later).toMatchObject({ inbox: 1, emails: 1 });
    expect(mail.map((m) => m.to)).toEqual(["cy@example.com", "us@example.com"]);
    expect(notifications).toHaveLength(3);
  });

  it("an email that fails is retried on the next check without a second inbox message", async () => {
    const { db, notifications } = fakeDb([people[0]!]);
    const now = new Date("2027-01-01T07:00:00Z");
    const failed = await runHolidayGreeting(db, "new-year-greeting", { now, send: async () => { throw new Error("provider down"); } });
    expect(failed).toMatchObject({ inbox: 1, emails: 0, remaining: 1 });
    const mail: string[] = [];
    const retry = await runHolidayGreeting(db, "new-year-greeting", { now, send: async (items) => void mail.push(...items.map((m) => m.html)) });
    expect(retry).toMatchObject({ inbox: 0, emails: 1, remaining: 0 });
    expect(mail[0]).toContain("Happy New Year, Maria! 🥂🎉");
    expect(mail[0]).toContain("Start Your Year");
    expect(notifications).toHaveLength(1);
  });

  it("does nothing on an ordinary day", async () => {
    const { db } = fakeDb(people);
    const r = await runHolidayGreeting(db, "christmas-greeting", { now: new Date("2026-12-23T07:30:00Z"), send: async () => { throw new Error("must not send"); } });
    expect(r).toEqual({ inbox: 0, emails: 0, remaining: 0, failures: [] });
  });
});
