import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { countCoachGenerations } from "../coach-allowance.server";

describe("Coach-only daily counting", () => {
  it("counts only successful initial/refined Coach requests completed today for the owner", async () => {
    const rows = [
      { user_id: "owner", stage: "initial", status: "ready", completed_at: "2026-12-29T10:00:00Z" },
      { user_id: "owner", stage: "refinement", status: "ready", completed_at: "2026-12-29T11:00:00Z" },
      { user_id: "owner", stage: "wod", status: "ready", completed_at: "2026-12-29T10:00:00Z" },
      { user_id: "owner", stage: "manual", status: "ready", completed_at: "2026-12-29T10:00:00Z" },
      { user_id: "owner", stage: "copy", status: "ready", completed_at: "2026-12-29T10:00:00Z" },
      { user_id: "owner", stage: "initial", status: "failed", completed_at: "2026-12-29T10:00:00Z" },
      { user_id: "other", stage: "initial", status: "ready", completed_at: "2026-12-29T10:00:00Z" },
      { user_id: "owner", stage: "initial", status: "ready", completed_at: "2026-12-28T10:00:00Z" },
    ];
    let selected = rows;
    const q = {
      select: vi.fn(() => q),
      eq: (key: string, value: string) => { selected = selected.filter(r => r[key as keyof typeof r] === value); return q; },
      in: (key: string, values: string[]) => { selected = selected.filter(r => values.includes(r[key as keyof typeof r])); return q; },
      gte: (key: string, value: string) => { selected = selected.filter(r => r[key as keyof typeof r] >= value); return Promise.resolve({ count: selected.length, error: null }); },
    };
    const from = vi.fn(() => q);
    expect(await countCoachGenerations({ from } as unknown as SupabaseClient, "owner", "2026-12-29T00:00:00Z")).toBe(2);
    expect(from).toHaveBeenCalledWith("workout_generation_requests");
    expect(q.select).toHaveBeenCalledWith("id", { count: "exact", head: true });
  });

  it("does not silently grant an allowance if its count cannot be read", async () => {
    const q = { select: () => q, eq: () => q, in: () => q, gte: async () => ({ count: null, error: { message: "Unavailable" } }) };
    await expect(countCoachGenerations({ from: () => q } as unknown as SupabaseClient, "owner", "2026-12-29T00:00:00Z")).rejects.toThrow("Unavailable");
  });
});
