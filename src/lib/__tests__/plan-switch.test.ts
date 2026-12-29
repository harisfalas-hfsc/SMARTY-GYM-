import { describe, expect, it, vi } from "vitest";
import { planSwitchBlocker, switchTargetFor } from "../plan-switch";
import { pendingSwitchAfterEvent, releasePlanSwitch, schedulePlanSwitch } from "../plan-switch.server";
import { renewalReminderFor } from "../billing-notify.server";

const active = { status: "active", cancelAtPeriodEnd: false } as const;

describe("who may switch membership", () => {
  it("Monthly can switch to Annual and Annual to Monthly", () => {
    expect(switchTargetFor("monthly")).toBe("annual");
    expect(switchTargetFor("annual")).toBe("monthly");
    expect(planSwitchBlocker({ plan: "monthly", ...active }, "annual")).toBeNull();
    expect(planSwitchBlocker({ plan: "annual", ...active }, "monthly")).toBeNull();
  });

  it("a Lifetime member cannot switch to anything", () => {
    expect(switchTargetFor("lifetime")).toBeNull();
    expect(planSwitchBlocker({ plan: "lifetime", ...active }, "monthly")).toContain("Lifetime");
    expect(planSwitchBlocker({ plan: "lifetime", ...active }, "annual")).toContain("Lifetime");
  });

  it("no switch while a payment is outstanding, the membership is ending, or there is none", () => {
    expect(planSwitchBlocker({ plan: "monthly", status: "past_due", cancelAtPeriodEnd: false }, "annual")).toContain("payment");
    expect(planSwitchBlocker({ plan: "monthly", status: "active", cancelAtPeriodEnd: true }, "annual")).toContain("Resume");
    expect(planSwitchBlocker({ plan: null, status: null, cancelAtPeriodEnd: false }, "annual")).not.toBeNull();
    expect(planSwitchBlocker({ plan: "monthly", status: "canceled", cancelAtPeriodEnd: false }, "annual")).not.toBeNull();
    expect(planSwitchBlocker({ plan: "annual", ...active }, "annual")).toContain("already");
  });
});

const START = Math.floor(Date.now() / 1000) - 15 * 86_400;
const END = START + 30 * 86_400;

function fakeStripe(schedule: string | null = null) {
  const phases = [{ start_date: START, end_date: END, items: [{ price: "price_monthly_now" }] }];
  return {
    prices: { list: vi.fn(async () => ({ data: [{ id: "price_annual_new", type: "recurring" }] })) },
    subscriptions: { retrieve: vi.fn(async () => ({ id: "sub_1", schedule, metadata: { userId: "u1" } })) },
    subscriptionSchedules: {
      create: vi.fn(async () => ({ id: "sched_new", phases })),
      retrieve: vi.fn(async () => ({ id: schedule, phases })),
      update: vi.fn(async () => ({})),
      release: vi.fn(async () => ({})),
    },
  };
}

describe("scheduling a Monthly to Annual switch", () => {
  it("starts the new membership when the paid month ends, with nothing charged in between", async () => {
    const stripe = fakeStripe();
    const result = await schedulePlanSwitch(stripe as never, "sub_1", "annual");
    expect(result.changeAt).toBe(new Date(END * 1000).toISOString());
    const update = stripe.subscriptionSchedules.update.mock.calls[0] as unknown as [string, any];
    expect(update[0]).toBe("sched_new");
    expect(update[1].proration_behavior).toBe("none");
    expect(update[1].end_behavior).toBe("release");
    // The paid month is kept exactly as it is.
    expect(update[1].phases[0]).toEqual({ items: [{ price: "price_monthly_now", quantity: 1 }], start_date: START, end_date: END });
    // Then a full year at the Annual price, still tied to the same member.
    expect(update[1].phases[1].items).toEqual([{ price: "price_annual_new", quantity: 1 }]);
    expect(update[1].phases[1].duration).toEqual({ interval: "year", interval_count: 1 });
    expect(update[1].phases[1].metadata).toEqual({ userId: "u1" });
  });

  it("leaves the membership untouched when the switch cannot be saved", async () => {
    const stripe = fakeStripe();
    stripe.subscriptionSchedules.update.mockRejectedValueOnce(new Error("card network down"));
    await expect(schedulePlanSwitch(stripe as never, "sub_1", "annual")).rejects.toThrow("card network down");
    expect(stripe.subscriptionSchedules.release).toHaveBeenCalledWith("sched_new");
  });

  it("cancelling the switch keeps the current membership running", async () => {
    const stripe = fakeStripe("sched_old");
    expect(await releasePlanSwitch(stripe as never, "sub_1")).toBe(true);
    expect(stripe.subscriptionSchedules.release).toHaveBeenCalledWith("sched_old");
    expect(await releasePlanSwitch(fakeStripe() as never, "sub_1")).toBe(false);
  });
});

describe("the saved switch follows what happens at the payment provider", () => {
  const saved = { pending_price_id: "membership_annual", pending_set_at: "2026-12-29T10:00:00Z" };
  const setAt = Date.parse(saved.pending_set_at) / 1000;

  it("is cleared once the member is on the new membership", () => {
    expect(pendingSwitchAfterEvent(saved, { priceId: "membership_annual", hasSchedule: true, created: setAt + 100 })).toBe("clear");
  });
  it("is kept while the switch is still waiting", () => {
    expect(pendingSwitchAfterEvent(saved, { priceId: "membership_monthly", hasSchedule: true, created: setAt + 100 })).toBe("keep");
  });
  it("is cleared when the switch was removed afterwards, but not by an older event", () => {
    expect(pendingSwitchAfterEvent(saved, { priceId: "membership_monthly", hasSchedule: false, created: setAt + 100 })).toBe("clear");
    expect(pendingSwitchAfterEvent(saved, { priceId: "membership_monthly", hasSchedule: false, created: setAt - 100 })).toBe("keep");
  });
});

describe("renewal reminder before a scheduled switch", () => {
  it("names the membership and price the member is about to be charged", () => {
    const now = Date.parse("2026-12-22T12:00:00Z");
    const r = renewalReminderFor(
      { user_id: "u1", current_period_end: new Date(now + 2 * 86_400_000).toISOString(), price_id: "membership_monthly", amount_cents: 699, pending_price_id: "membership_annual" },
      now,
    );
    expect(r?.body).toContain("€49.99/year");
    expect(r?.body).not.toContain("€6.99");
  });
});
