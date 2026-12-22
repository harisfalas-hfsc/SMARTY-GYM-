import { describe, expect, it } from "vitest";
import { renewalReminderFor } from "../billing-notify.server";

const NOW = Date.parse("2026-12-22T12:00:00Z");
const inDays = (days: number) => new Date(NOW + days * 86_400_000).toISOString();
const row = (over: Partial<Parameters<typeof renewalReminderFor>[0]>) => ({
  user_id: "u1",
  current_period_end: inDays(2),
  price_id: "membership_monthly",
  amount_cents: 699,
  ...over,
});

describe("membership renewal reminders", () => {
  it("reminds three days before the renewal", () => {
    const r = renewalReminderFor(row({ current_period_end: inDays(2.5) }), NOW);
    expect(r?.title).toBe("Your membership renews in 3 days");
  });

  it("reminds again the day before the renewal", () => {
    const r = renewalReminderFor(row({ current_period_end: inDays(0.5) }), NOW);
    expect(r?.title).toBe("Your membership renews tomorrow");
  });

  it("stays silent when the renewal is more than three days away or already past", () => {
    expect(renewalReminderFor(row({ current_period_end: inDays(4) }), NOW)).toBeNull();
    expect(renewalReminderFor(row({ current_period_end: inDays(-1) }), NOW)).toBeNull();
  });

  it("a member who joined at €9.99 is told €9.99, a new member €6.99", () => {
    expect(renewalReminderFor(row({ amount_cents: 999 }), NOW)?.body).toContain("€9.99/month");
    expect(renewalReminderFor(row({ amount_cents: 699 }), NOW)?.body).toContain("€6.99/month");
    expect(renewalReminderFor(row({ price_id: "membership_annual", amount_cents: 4999 }), NOW)?.body).toContain("€49.99/year");
  });

  it("a Lifetime member is never reminded", () => {
    expect(renewalReminderFor(row({ price_id: "membership_lifetime", amount_cents: 11999, current_period_end: null }), NOW)).toBeNull();
    expect(renewalReminderFor(row({ price_id: "membership_lifetime", amount_cents: 11999 }), NOW)).toBeNull();
  });

  it("each reminder is sent once per billing period", () => {
    const end = inDays(2);
    expect(renewalReminderFor(row({ current_period_end: end }), NOW)?.dedupeKey).toBe(`renew-3d:${end}`);
  });
});
