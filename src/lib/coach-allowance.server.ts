import type { SupabaseClient } from "@supabase/supabase-js";

/** The service-owned request ledger distinguishes Coach builds from all saved copies.
 * Caller is a server-only authenticated access check; never accept userId from client input.
 */
export async function countCoachGenerations(db: SupabaseClient, userId: string, dayStart: string): Promise<number> {
  const { count, error } = await db.from("workout_generation_requests")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("status", "ready")
    .in("stage", ["initial", "refinement"])
    .gte("completed_at", dayStart);
  if (error) throw new Error(error.message);
  return count ?? 0;
}
