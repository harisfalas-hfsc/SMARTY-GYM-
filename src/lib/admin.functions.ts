import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Category } from "@/lib/workout/spec";
import type { WorkoutRules } from "@/lib/settings.server";
import { planOfPriceId, planPriceLabel } from "@/lib/membership-plans";

async function assertAdmin(ctx: { supabase: any; userId: string; claims: any }) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: role } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", ctx.userId)
    .eq("role", "admin")
    .maybeSingle();
  if (!role) throw new Error("Forbidden: admin access required");
}

/** How a member currently has access. */
export type MembershipKind = import("./gifts/admin-reporting").MemberKind;

export type AdminUserRow = {
  id: string;
  email: string;
  name: string;
  age: number | null;
  created_at: string;
  is_admin: boolean;
  workouts: number;
  wod_subscribed: boolean;
  profile_complete: boolean;
  /** Access source: paid subscriber, admin-granted complimentary, or free member. */
  membership: MembershipKind;
  membership_status: string | null;
  membership_provider: string | null;
  /** Monthly or Annual for a paying subscriber; null otherwise. */
  membership_plan: "monthly" | "annual" | "lifetime" | null;
  /** "€9.99/month" style price this subscriber actually pays. */
  membership_price: string | null;
  membership_until: string | null;
  gift_sender: string | null;
  cancellation_status: "ended" | "renewal-off" | null;
  cancellation_until: string | null;
};

export const adminListUsers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { search?: string }) => data)
  .handler(async ({ context, data }): Promise<{ users: AdminUserRow[] } | { error: string }> => {
    try {
      await assertAdmin(context as any);
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

      // Fetch auth users to get email + created_at (paginated up to 1000)
      const authUsersMap = new Map<string, { email: string | null; created_at: string }>();
      let page = 1;
      for (;;) {
        const { data: list, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 200 });
        if (error) return { error: error.message };
        for (const u of list.users) {
          authUsersMap.set(u.id, { email: u.email ?? null, created_at: u.created_at });
        }
        if (list.users.length < 200) break;
        page++;
      }

      const profiles: any[] = [];
      for (let offset = 0; ; offset += 1000) {
        const { data: page, error } = await supabaseAdmin.from("profiles")
          .select("id, display_name, bonus_credits, created_at, age, onboarded, wod_mode, fitness_level, primary_goal, preferred_environment, typical_duration_min, preferred_equipment")
          .order("id").range(offset, offset + 999);
        if (error) return { error: error.message };
        profiles.push(...(page ?? []));
        if ((page ?? []).length < 1000) break;
      }
      const knownProfiles = new Set(profiles.map(p => p.id));
      for (const [id, auth] of authUsersMap) if (!knownProfiles.has(id)) profiles.push({ id, created_at: auth.created_at });

      const ids = (profiles ?? []).map((p: any) => p.id);
      const filterIds = ids.length ? ids : ["00000000-0000-0000-0000-000000000000"];

      const [{ data: roles }, { data: workouts }, { data: subs }, { data: gifts, error: giftError }] =
        await Promise.all([
          supabaseAdmin.from("user_roles").select("user_id, role").in("user_id", filterIds),
          supabaseAdmin.from("workouts").select("user_id").in("user_id", filterIds).limit(20000),
          supabaseAdmin
            .from("subscriptions")
            .select("user_id, provider, status, current_period_end, updated_at, cancel_at_period_end, environment, price_id, amount_cents")
            .in("user_id", filterIds)
            .order("updated_at", { ascending: false }),
          supabaseAdmin.from("smarty_gifts").select("recipient_id,sender_name,premium_ends_at,status").eq("environment", "live").eq("status", "claimed").gt("premium_ends_at", new Date().toISOString()),
        ]);
      if (giftError) return { error: giftError.message };
      const giftByUser = new Map((gifts ?? []).map(g => [g.recipient_id, g]));
      const { memberKind } = await import("./gifts/admin-reporting");
      const { isCancelledSubscription } = await import("./subscription-cancellation");
      const cancellations = new Map<string, any>();
      for (const s of subs ?? []) if (isCancelledSubscription(s) && !cancellations.has(s.user_id)) cancellations.set(s.user_id, s);

      const adminByUser = new Set<string>();
      for (const r of (roles ?? []) as any[]) if (r.role === "admin") adminByUser.add(r.user_id);

      const workoutsByUser = new Map<string, number>();
      for (const w of (workouts ?? []) as any[]) {
        workoutsByUser.set(w.user_id, (workoutsByUser.get(w.user_id) ?? 0) + 1);
      }

      // Keep the strongest access row per member: a live paid subscription wins
      // over an admin grant, which wins over anything expired or canceled.
      const subByUser = new Map<string, any>();
      const isLive = (s: any) =>
        ["active", "trialing", "past_due"].includes(s.status) &&
        (!s.current_period_end || new Date(s.current_period_end).getTime() > Date.now());
      for (const s of (subs ?? []) as any[]) {
        const current = subByUser.get(s.user_id);
        if (!current) {
          subByUser.set(s.user_id, s);
          continue;
        }
        const rank = (row: any) =>
          (isLive(row) ? 2 : 0) + (row.provider && row.provider !== "admin_grant" ? 1 : 0);
        if (rank(s) > rank(current)) subByUser.set(s.user_id, s);
      }

      const users: AdminUserRow[] = (profiles ?? []).map((p: any) => {
        const auth = authUsersMap.get(p.id);
        const sub = subByUser.get(p.id);
        const live = sub ? isLive(sub) : false;
        const gift = giftByUser.get(p.id);
        const membership = memberKind({ subscriptionActive: live, complimentary: sub?.provider === "admin_grant", giftActive: Boolean(gift) });
        return {
          id: p.id,
          email: auth?.email ?? "",
          name: p.display_name ?? "",
          age: p.age ?? null,
          created_at: p.created_at,
          is_admin: adminByUser.has(p.id),
          workouts: workoutsByUser.get(p.id) ?? 0,
          wod_subscribed: Boolean(p.wod_mode),
          membership,
          membership_status: sub?.status ?? null,
          membership_provider: sub?.provider ?? null,
          membership_plan: membership === "subscriber" ? (planOfPriceId(sub?.price_id) ?? "monthly") : null,
          membership_price: membership === "subscriber" ? planPriceLabel(planOfPriceId(sub?.price_id) ?? "monthly", sub?.amount_cents) : null,
          membership_until: membership === "gift" ? gift?.premium_ends_at ?? null : sub?.current_period_end ?? null,
          gift_sender: gift?.sender_name ?? null,
          cancellation_status: cancellations.has(p.id) ? (cancellations.get(p.id).status === "canceled" ? "ended" : "renewal-off") : null,
          cancellation_until: cancellations.get(p.id)?.current_period_end ?? null,
          profile_complete: Boolean(
            p.onboarded &&
              p.age &&
              p.fitness_level &&
              p.primary_goal &&
              p.typical_duration_min &&
              Array.isArray(p.preferred_equipment) &&
              p.preferred_equipment.length,
          ),
        };
      });

      const q = data.search?.trim().toLowerCase();
      const filtered = q
        ? users.filter((u) => u.email.toLowerCase().includes(q) || u.name.toLowerCase().includes(q))
        : users;

      return { users: filtered.sort((a, b) => b.created_at.localeCompare(a.created_at)) };
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Failed to list users" };
    }
  });

export type AdminStats = {
  totalUsers: number;
  newUsers30d: number;
  wodSubscribers: number;
  workoutsTotal: number;
  workoutsToday: number;
  workoutsCompleted: number;
  wodWorkouts: number;
  admins: number;
};

export const adminGetStats = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ stats: AdminStats } | { error: string }> => {
    try {
      await assertAdmin(context as any);
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const since30 = new Date(Date.now() - 30 * 86_400_000).toISOString();
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);

      const count = (q: any) => q.then((r: any) => r.count ?? 0);
      const [
        totalUsers,
        newUsers30d,
        wodSubscribers,
        workoutsTotal,
        workoutsToday,
        workoutsCompleted,
        wodWorkouts,
        admins,
      ] = await Promise.all([
        count(supabaseAdmin.from("profiles").select("id", { count: "exact", head: true })),
        count(
          supabaseAdmin
            .from("profiles")
            .select("id", { count: "exact", head: true })
            .gte("created_at", since30),
        ),
        count(
          supabaseAdmin
            .from("profiles")
            .select("id", { count: "exact", head: true })
            .eq("wod_mode", true),
        ),
        count(supabaseAdmin.from("workouts").select("id", { count: "exact", head: true })),
        count(
          supabaseAdmin
            .from("workouts")
            .select("id", { count: "exact", head: true })
            .gte("created_at", startOfToday.toISOString()),
        ),
        count(
          supabaseAdmin
            .from("workouts")
            .select("id", { count: "exact", head: true })
            .eq("status", "completed"),
        ),
        count(
          supabaseAdmin
            .from("workouts")
            .select("id", { count: "exact", head: true })
            .eq("is_wod", true),
        ),
        count(supabaseAdmin.from("user_roles").select("id", { count: "exact", head: true }).eq("role", "admin")),
      ]);

      return {
        stats: {
          totalUsers,
          newUsers30d,
          wodSubscribers,
          workoutsTotal,
          workoutsToday,
          workoutsCompleted,
          wodWorkouts,
          admins,
        },
      };
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Failed to load stats" };
    }
  });


/** Gives a member premium access for a number of months, without charging them. */
export const adminGrantPremium = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { userId: string; months: number }) => data)
  .handler(async ({ context, data }): Promise<{ ok: true; until: string } | { error: string }> => {
    try {
      await assertAdmin(context as any);
      const months = Math.max(1, Math.min(36, Math.round(Number(data.months) || 1)));
      if (!data.userId) return { error: "Missing user" };
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

      const { data: existing } = await supabaseAdmin
        .from("subscriptions")
        .select("id, current_period_end")
        .eq("user_id", data.userId)
        .eq("provider", "admin_grant")
        .maybeSingle();

      const base =
        existing?.current_period_end && new Date(existing.current_period_end).getTime() > Date.now()
          ? new Date(existing.current_period_end)
          : new Date();
      const until = new Date(base);
      until.setMonth(until.getMonth() + months);

      if (existing) {
        const { error } = await supabaseAdmin
          .from("subscriptions")
          .update({
            status: "active",
            current_period_end: until.toISOString(),
            cancel_at_period_end: false,
          } as never)
          .eq("id", (existing as any).id);
        if (error) return { error: error.message };
      } else {
        const { error } = await supabaseAdmin.from("subscriptions").insert({
          user_id: data.userId,
          provider: "admin_grant",
          status: "active",
          environment: "live",
          current_period_start: new Date().toISOString(),
          current_period_end: until.toISOString(),
        } as never);
        if (error) return { error: error.message };
      }
      return { ok: true, until: until.toISOString() };
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Failed to grant premium" };
    }
  });

/** Revokes app-side premium access. Stripe billing itself is managed in Stripe. */
export const adminRevokePremium = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { userId: string }) => data)
  .handler(async ({ context, data }): Promise<{ ok: true } | { error: string }> => {
    try {
      await assertAdmin(context as any);
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { error } = await supabaseAdmin
        .from("subscriptions")
        .update({
          status: "canceled",
          current_period_end: new Date().toISOString(),
          cancel_at_period_end: true,
        } as never)
        .eq("user_id", data.userId);
      if (error) return { error: error.message };
      const { error: giftError } = await supabaseAdmin.from("smarty_gifts").update({ premium_ends_at: new Date().toISOString() }).eq("recipient_id", data.userId).eq("status", "claimed");
      if (giftError) return { error: giftError.message };
      await supabaseAdmin
        .from("profiles")
        .update({ wod_mode: false, auto_workout_enabled: false } as never)
        .eq("id", data.userId);
      return { ok: true };
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Failed to revoke premium" };
    }
  });


export const adminSetRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { userId: string; makeAdmin: boolean }) => data)
  .handler(async ({ context, data }): Promise<{ ok: true } | { error: string }> => {
    try {
      await assertAdmin(context as any);
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      if (data.makeAdmin) {
        const { error } = await supabaseAdmin
          .from("user_roles")
          .upsert({ user_id: data.userId, role: "admin" }, { onConflict: "user_id,role" });
        if (error) return { error: error.message };
      } else {
        const { error } = await supabaseAdmin
          .from("user_roles")
          .delete()
          .eq("user_id", data.userId)
          .eq("role", "admin");
        if (error) return { error: error.message };
      }
      return { ok: true };
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Failed" };
    }
  });

export type AdminCycleDay = {
  day: number;
  category: string;
  difficulty: string | null;
  stars: [number, number] | null;
  strengthFocus?: string;
  overridden: boolean;
};

export const adminGetSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(
    async ({
      context,
    }): Promise<{ rules: WorkoutRules; cycle: AdminCycleDay[] } | { error: string }> => {
      try {
        await assertAdmin(context as any);
        const { getWorkoutRules, resolveFullCycle, getCycleOverrides } = await import(
          "@/lib/settings.server"
        );
        const [rules, cycle, overrides] = await Promise.all([
          getWorkoutRules(),
          resolveFullCycle(),
          getCycleOverrides(),
        ]);
        return {
          rules,
          cycle: cycle.map((d) => ({
            day: d.day,
            category: d.category,
            difficulty: d.difficulty,
            stars: d.stars,
            ...(d.strengthFocus ? { strengthFocus: d.strengthFocus } : {}),
            overridden: Boolean(overrides[String(d.day)]),
          })),
        };
      } catch (e) {
        return { error: e instanceof Error ? e.message : "Failed to load settings" };
      }
    },
  );

export const adminSaveRules = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: Partial<WorkoutRules>) => data)
  .handler(async ({ context, data }): Promise<{ rules: WorkoutRules } | { error: string }> => {
    try {
      await assertAdmin(context as any);
      const { saveWorkoutRules } = await import("@/lib/settings.server");
      return { rules: await saveWorkoutRules(data) };
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Failed to save rules" };
    }
  });

export const adminSaveCycleDay = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (data: {
      day: number;
      category?: Category;
      difficulty?: "Beginner" | "Intermediate" | "Advanced" | null;
      reset?: boolean;
    }) => data,
  )
  .handler(async ({ context, data }): Promise<{ ok: true } | { error: string }> => {
    try {
      await assertAdmin(context as any);
      const { saveCycleOverride } = await import("@/lib/settings.server");
      if (data.reset) await saveCycleOverride(data.day, null);
      else
        await saveCycleOverride(data.day, {
          ...(data.category ? { category: data.category } : {}),
          ...(data.difficulty !== undefined ? { difficulty: data.difficulty } : {}),
        });
      return { ok: true };
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Failed to save cycle day" };
    }
  });

/* ---------------------------------------------------------------------------
 * Workout archive — every workout ever generated, for any member,
 * by request or as Workout of the Day.
 * ------------------------------------------------------------------------- */

export type AdminWorkoutRow = {
  id: string;
  serial: number | null;
  name: string;
  category: string;
  format: string | null;
  focus: string | null;
  difficulty_stars: number;
  difficulty_label: string | null;
  duration_min: number;
  equipment: string[];
  location: string | null;
  mood: string | null;
  status: string;
  is_wod: boolean;
  wod_date: string | null;
  created_at: string;
  completed_at: string | null;
  user_id: string;
  user_name: string;
  user_email: string;
};

export type AdminWorkoutFilters = {
  userId?: string;
  search?: string;
  category?: string;
  focus?: string;
  /** all | wod | request */
  source?: string;
  status?: string;
  stars?: number;
  equipment?: string;
  /** all | short (<=15) | medium (16-35) | long (>35) */
  duration?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
};

export type AdminWorkoutFacets = {
  categories: string[];
  focuses: string[];
  equipment: string[];
  statuses: string[];
};

export const adminListWorkouts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: AdminWorkoutFilters) => data)
  .handler(
    async ({
      context,
      data,
    }): Promise<
      | { workouts: AdminWorkoutRow[]; total: number; facets: AdminWorkoutFacets }
      | { error: string }
    > => {
      try {
        await assertAdmin(context as any);
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        const page = Math.max(1, Math.round(Number(data.page) || 1));
        const pageSize = Math.min(100, Math.max(10, Math.round(Number(data.pageSize) || 25)));

        let q = supabaseAdmin
          .from("workouts")
          .select(
            "id, serial, name, category, format, focus, difficulty_stars, difficulty_label, duration_min, equipment, location, mood, status, is_wod, wod_date, created_at, completed_at, user_id",
            { count: "exact" },
          )
          .order("created_at", { ascending: false });

        if (data.userId) q = q.eq("user_id", data.userId);
        if (data.category && data.category !== "all") q = q.eq("category", data.category);
        if (data.focus && data.focus !== "all") q = q.eq("focus", data.focus);
        if (data.status && data.status !== "all") q = q.eq("status", data.status);
        if (data.source === "wod") q = q.eq("is_wod", true);
        if (data.source === "request") q = q.eq("is_wod", false);
        if (data.stars) q = q.eq("difficulty_stars", data.stars);
        if (data.equipment && data.equipment !== "all") q = q.contains("equipment", [data.equipment]);
        // Same duration buckets as the public Smarty Workouts filter.
        const range = /^(\d+)-(\d+)$/.exec(data.duration ?? "");
        if (range) q = q.gte("duration_min", Number(range[1])).lte("duration_min", Number(range[2]));
        if (data.from) q = q.gte("created_at", new Date(data.from).toISOString());
        if (data.to) {
          const end = new Date(data.to);
          end.setHours(23, 59, 59, 999);
          q = q.lte("created_at", end.toISOString());
        }
        const search = data.search?.trim();
        if (search) {
          // Match the workout name, or any member whose name/email matches.
          const { data: matches } = await supabaseAdmin
            .from("profiles")
            .select("id")
            .or(`display_name.ilike.%${search}%,email.ilike.%${search}%`)
            .limit(500);
          const ids = ((matches ?? []) as any[]).map((p) => p.id);
          if (ids.length) {
            q = q.or(`name.ilike.%${search}%,user_id.in.(${ids.join(",")})`);
          } else {
            q = q.ilike("name", `%${search}%`);
          }
        }

        const { data: rows, error, count } = await q.range((page - 1) * pageSize, page * pageSize - 1);
        if (error) return { error: error.message };

        const list = (rows ?? []) as any[];
        const userIds = [...new Set(list.map((w) => w.user_id))];
        const nameById = new Map<string, { name: string; email: string }>();
        if (userIds.length) {
          const { data: profiles } = await supabaseAdmin
            .from("profiles")
            .select("id, display_name, email")
            .in("id", userIds);
          for (const p of (profiles ?? []) as any[])
            nameById.set(p.id, { name: p.display_name ?? "", email: p.email ?? "" });

          // Older profiles can predate the email column. Admin Auth is the
          // authoritative fallback, so every archive row identifies its owner.
          await Promise.all(
            userIds.map(async (id) => {
              const current = nameById.get(id);
              if (current?.email) return;
              const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(id);
              const user = authUser.user;
              if (!user) return;
              nameById.set(id, {
                name:
                  current?.name ||
                  String(user.user_metadata?.full_name ?? user.user_metadata?.name ?? ""),
                email: user.email ?? "",
              });
            }),
          );
        }

        // Facet values across the whole archive so filters never show dead options.
        const { data: facetRows } = await supabaseAdmin
          .from("workouts")
          .select("category, focus, equipment, status")
          .limit(20000);
        const categories = new Set<string>();
        const focuses = new Set<string>();
        const equipment = new Set<string>();
        const statuses = new Set<string>();
        for (const r of (facetRows ?? []) as any[]) {
          if (r.category) categories.add(r.category);
          if (r.focus) focuses.add(r.focus);
          if (r.status) statuses.add(r.status);
          for (const e of (r.equipment ?? []) as string[]) if (e) equipment.add(e);
        }

        return {
          total: count ?? list.length,
          facets: {
            categories: [...categories].sort(),
            focuses: [...focuses].sort(),
            equipment: [...equipment].sort(),
            statuses: [...statuses].sort(),
          },
          workouts: list.map((w) => ({
            id: w.id,
            serial: w.serial ?? null,
            name: w.name,
            category: w.category,
            format: w.format ?? null,
            focus: w.focus ?? null,
            difficulty_stars: w.difficulty_stars ?? 0,
            difficulty_label: w.difficulty_label ?? null,
            duration_min: w.duration_min ?? 0,
            equipment: (w.equipment ?? []) as string[],
            location: w.location ?? null,
            mood: w.mood ?? null,
            status: w.status,
            is_wod: Boolean(w.is_wod),
            wod_date: w.wod_date ?? null,
            created_at: w.created_at,
            completed_at: w.completed_at ?? null,
            user_id: w.user_id,
            user_name: nameById.get(w.user_id)?.name ?? "",
            user_email: nameById.get(w.user_id)?.email ?? "",
          })),
        };
      } catch (e) {
        return { error: e instanceof Error ? e.message : "Failed to load workouts" };
      }
    },
  );

export type AdminWorkoutDetail = AdminWorkoutRow & {
  image_url: string | null;
  duration_label: string | null;
  created_by: string | null;
  coach_rationale: string[];
  is_favorite: boolean;
  rating: number | null;
  description_html: string | null;
  instructions_html: string | null;
  tips_html: string | null;
  main_workout: string | null;
  rationale: string | null;
};

export const adminGetWorkout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { id: string }) => data)
  .handler(
    async ({ context, data }): Promise<{ workout: AdminWorkoutDetail } | { error: string }> => {
      try {
        await assertAdmin(context as any);
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: w, error } = await supabaseAdmin
          .from("workouts")
          .select("*")
          .eq("id", data.id)
          .maybeSingle();
        if (error) return { error: error.message };
        if (!w) return { error: "Workout not found" };
        const row = w as any;
        const { data: p } = await supabaseAdmin
          .from("profiles")
          .select("display_name, email")
          .eq("id", row.user_id)
          .maybeSingle();
        let ownerName = (p as any)?.display_name ?? "";
        let ownerEmail = (p as any)?.email ?? "";
        if (!ownerEmail) {
          const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(row.user_id);
          ownerEmail = authUser.user?.email ?? "";
          ownerName =
            ownerName ||
            String(
              authUser.user?.user_metadata?.full_name ?? authUser.user?.user_metadata?.name ?? "",
            );
        }
        return {
          workout: {
            ...row,
            equipment: (row.equipment ?? []) as string[],
            user_name: ownerName,
            user_email: ownerEmail,
          } as AdminWorkoutDetail,
        };
      } catch (e) {
        return { error: e instanceof Error ? e.message : "Failed to load workout" };
      }
    },
  );

export const adminGetFreeAccessMode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ enabled: boolean } | { error: string }> => {
    try {
      await assertAdmin(context as any);
      const { isFreeAccessMode } = await import("@/lib/free-access.server");
      return { enabled: await isFreeAccessMode() };
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Failed" };
    }
  });

export const adminSetFreeAccessMode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { enabled: boolean }) => data)
  .handler(async ({ context, data }): Promise<{ enabled: boolean } | { error: string }> => {
    try {
      await assertAdmin(context as any);
      const { setFreeAccessMode } = await import("@/lib/free-access.server");
      return { enabled: await setFreeAccessMode(Boolean(data.enabled)) };
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Failed" };
    }
  });

export type AdminBadgeCounts = Record<string, number>;

/**
 * Per-section "needs your attention" counters for the Admin hub.
 * Reports/messages use their own open/unread state; the rest count rows
 * created since the last time this admin opened that section (client-tracked).
 */
export const adminGetSectionBadges = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { seen?: Record<string, string> }) => data ?? {})
  .handler(async ({ context, data }): Promise<{ badges: AdminBadgeCounts }> => {
    try {
      await assertAdmin(context as any);
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const seen = data?.seen ?? {};
      const since = (key: string) =>
        seen[key] ?? new Date(Date.now() - 7 * 86_400_000).toISOString();
      const count = (q: any) => q.then((r: any) => r.count ?? 0);

      const [reports, messages, payments, revenue, customers, subscribers, workouts, awards] =
        await Promise.all([
          count(
            supabaseAdmin
              .from("community_reports")
              .select("id", { count: "exact", head: true })
              .eq("status", "open"),
          ),
          count(
            supabaseAdmin
              .from("support_threads")
              .select("id", { count: "exact", head: true })
              .eq("admin_unread", true),
          ),
          count(
            supabaseAdmin
              .from("subscriptions")
              .select("id", { count: "exact", head: true })
              .gt("created_at", since("payments")),
          ),
          count(
            supabaseAdmin
              .from("subscriptions")
              .select("id", { count: "exact", head: true })
              .gt("updated_at", since("revenue")),
          ),
          count(
            supabaseAdmin
              .from("profiles")
              .select("id", { count: "exact", head: true })
              .gt("created_at", since("customers")),
          ),
          count(
            supabaseAdmin
              .from("subscriptions")
              .select("id", { count: "exact", head: true })
              .eq("status", "active")
              .gt("created_at", since("subscribers")),
          ),
          count(
            supabaseAdmin
              .from("workouts")
              .select("id", { count: "exact", head: true })
              .gt("created_at", since("workouts")),
          ),
          count(
            supabaseAdmin
              .from("user_badges")
              .select("id", { count: "exact", head: true })
              .gt("earned_at", since("awards")),
          ),
        ]);

      // Free mode is a settings switch with nothing new to review, so it never shows a count.
      // New memberships are already counted on Revenue and Subscribers.
      void payments;
      return {
        badges: { reports, messages, revenue, customers, subscribers, workouts, awards },
      };
    } catch {
      return { badges: {} };
    }
  });

/** Server-side admin check for client route gating (no emails in the bundle). */
export const adminCheckAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ isAdmin: boolean }> => {
    try {
      await assertAdmin(context as any);
      return { isAdmin: true };
    } catch {
      return { isAdmin: false };
    }
  });

/* ------------------------------------------------------------------ *
 * Member detail — the real training profile and real history of one
 * member, read straight from their own rows (no sample data).
 * ------------------------------------------------------------------ */

export type AdminMemberDetail = {
  id: string;
  email: string;
  name: string;
  joined_at: string;
  last_sign_in_at: string | null;
  email_confirmed: boolean;
  is_admin: boolean;
  /** Training profile, exactly as the member filled it in. */
  profile: {
    age: number | null;
    gender: string | null;
    height_cm: number | null;
    weight_kg: number | null;
    experience: string | null;
    fitness_level: string | null;
    primary_goal: string | null;
    secondary_goal: string | null;
    training_frequency: number | null;
    typical_duration_min: number | null;
    preferred_categories: string[];
    preferred_equipment: string[];
    preferred_environment: string | null;
    limitations: string[];
    favorite_exercises: string[];
    disliked_exercises: string[];
    use_library_preferences: boolean;
    onboarded: boolean;
    timezone: string | null;
    wod_mode: boolean;
    wod_level: string | null;
    health_acknowledged_at: string | null;
    updated_at: string | null;
  } | null;
  /** Membership + engagement. */
  membership: {
    status: string | null;
    active: boolean;
    provider: string | null;
    current_period_end: string | null;
  };
  progress: {
    score: number;
    workouts_generated: number;
    workouts_completed: number;
    active_days: number;
    current_streak: number;
    longest_streak: number;
    badge_points: number;
  } | null;
  totals: {
    workouts: number;
    completed: number;
    scheduled: number;
    favorites: number;
    shared: number;
    logged_sets: number;
    last_workout_at: string | null;
    last_completed_at: string | null;
  };
  /** Real training history, newest first. */
  history: Array<{
    id: string;
    name: string;
    category: string;
    format: string | null;
    focus: string | null;
    difficulty_stars: number;
    duration_min: number;
    status: string;
    created_at: string;
    completed_at: string | null;
    is_wod: boolean;
    rpe: number | null;
    feeling: string | null;
    difficulty_rating: string | null;
    comment: string | null;
    result_note: string | null;
  }>;
  badges: Array<{ id: string; name: string; category: string; earned_at: string }>;
};

export const adminGetMemberDetail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { userId: string }) => data)
  .handler(
    async ({ context, data }): Promise<{ member: AdminMemberDetail } | { error: string }> => {
      try {
        await assertAdmin(context as any);
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        const [
          { data: authUser },
          { data: profile },
          { data: progress },
          { data: sub },
          { data: workouts },
          { data: feedback },
          { data: results },
          { data: badges },
          { count: setCount },
          { data: role },
        ] = await Promise.all([
          supabaseAdmin.auth.admin.getUserById(data.userId),
          supabaseAdmin.from("profiles").select("*").eq("id", data.userId).maybeSingle(),
          supabaseAdmin.from("user_progress").select("*").eq("user_id", data.userId).maybeSingle(),
          supabaseAdmin
            .from("subscriptions")
            .select("status, provider, current_period_end, updated_at")
            .eq("user_id", data.userId)
            .order("updated_at", { ascending: false })
            .limit(1)
            .maybeSingle(),
          supabaseAdmin
            .from("workouts")
            .select(
              "id, name, category, format, focus, difficulty_stars, duration_min, status, created_at, completed_at, is_wod, is_favorite, is_shared, scheduled_at",
            )
            .eq("user_id", data.userId)
            .order("created_at", { ascending: false })
            .limit(200),
          supabaseAdmin
            .from("workout_feedback")
            .select("workout_id, rpe, feeling, difficulty_rating, comment, created_at")
            .eq("user_id", data.userId)
            .order("created_at", { ascending: false })
            .limit(300),
          supabaseAdmin
            .from("workout_results")
            .select("workout_id, analysis_note, created_at")
            .eq("user_id", data.userId)
            .order("created_at", { ascending: false })
            .limit(300),
          supabaseAdmin
            .from("user_badges")
            .select("badge_id, badge_name, category, earned_at")
            .eq("user_id", data.userId)
            .order("earned_at", { ascending: false })
            .limit(50),
          supabaseAdmin
            .from("set_logs")
            .select("id", { count: "exact", head: true })
            .eq("user_id", data.userId),
          supabaseAdmin
            .from("user_roles")
            .select("role")
            .eq("user_id", data.userId)
            .eq("role", "admin")
            .maybeSingle(),
        ]);

        const p = profile as any;
        const rows = ((workouts as any[]) ?? []);
        const feedbackByWorkout = new Map<string, any>();
        for (const f of ((feedback as any[]) ?? [])) {
          if (!feedbackByWorkout.has(f.workout_id)) feedbackByWorkout.set(f.workout_id, f);
        }
        const resultByWorkout = new Map<string, any>();
        for (const r of ((results as any[]) ?? [])) {
          if (!resultByWorkout.has(r.workout_id)) resultByWorkout.set(r.workout_id, r);
        }

        const completed = rows.filter((w) => w.status === "completed");
        const periodEnd = (sub as any)?.current_period_end
          ? new Date((sub as any).current_period_end).getTime()
          : null;
        const email = authUser?.user?.email ?? p?.email ?? "";

        const member: AdminMemberDetail = {
          id: data.userId,
          email,
          name: p?.display_name ?? "",
          joined_at: authUser?.user?.created_at ?? p?.created_at ?? "",
          last_sign_in_at: authUser?.user?.last_sign_in_at ?? null,
          email_confirmed: Boolean(authUser?.user?.email_confirmed_at),
          is_admin: Boolean(role),
          profile: p
            ? {
                age: p.age ?? null,
                gender: p.gender ?? null,
                height_cm: p.height_cm ?? null,
                weight_kg: p.weight_kg ?? null,
                experience: p.experience ?? null,
                fitness_level: p.fitness_level ?? null,
                primary_goal: p.primary_goal ?? null,
                secondary_goal: p.secondary_goal ?? null,
                training_frequency: p.training_frequency ?? null,
                typical_duration_min: p.typical_duration_min ?? null,
                preferred_categories: p.preferred_categories ?? [],
                preferred_equipment: p.preferred_equipment ?? [],
                preferred_environment: p.preferred_environment ?? null,
                limitations: p.limitations ?? [],
                favorite_exercises: p.favorite_exercises ?? [],
                disliked_exercises: p.disliked_exercises ?? [],
                use_library_preferences: Boolean(p.use_library_preferences),
                onboarded: Boolean(p.onboarded),
                timezone: p.timezone ?? null,
                wod_mode: Boolean(p.wod_mode),
                wod_level: p.wod_level ?? null,
                health_acknowledged_at: p.health_acknowledged_at ?? null,
                updated_at: p.updated_at ?? null,
              }
            : null,
          membership: {
            status: (sub as any)?.status ?? null,
            active:
              Boolean(sub) &&
              ["active", "trialing"].includes((sub as any).status) &&
              (!periodEnd || periodEnd > Date.now()),
            provider: (sub as any)?.provider ?? null,
            current_period_end: (sub as any)?.current_period_end ?? null,
            
          },
          progress: progress
            ? {
                score: (progress as any).score ?? 0,
                workouts_generated: (progress as any).workouts_generated ?? 0,
                workouts_completed: (progress as any).workouts_completed ?? 0,
                active_days: (progress as any).active_days ?? 0,
                current_streak: (progress as any).current_streak ?? 0,
                longest_streak: (progress as any).longest_streak ?? 0,
                badge_points: (progress as any).badge_points ?? 0,
              }
            : null,
          totals: {
            workouts: rows.length,
            completed: completed.length,
            scheduled: rows.filter((w) => w.scheduled_at).length,
            favorites: rows.filter((w) => w.is_favorite).length,
            shared: rows.filter((w) => w.is_shared).length,
            logged_sets: setCount ?? 0,
            last_workout_at: rows[0]?.created_at ?? null,
            last_completed_at: completed[0]?.completed_at ?? null,
          },
          history: rows.slice(0, 50).map((w) => {
            const f = feedbackByWorkout.get(w.id);
            const r = resultByWorkout.get(w.id);
            return {
              id: w.id,
              name: w.name,
              category: w.category,
              format: w.format ?? null,
              focus: w.focus ?? null,
              difficulty_stars: w.difficulty_stars ?? 0,
              duration_min: w.duration_min ?? 0,
              status: w.status,
              created_at: w.created_at,
              completed_at: w.completed_at ?? null,
              is_wod: Boolean(w.is_wod),
              rpe: f?.rpe ?? null,
              feeling: f?.feeling ?? null,
              difficulty_rating: f?.difficulty_rating ?? null,
              comment: f?.comment ?? null,
              result_note: r?.analysis_note ?? null,
            };
          }),
          badges: ((badges as any[]) ?? []).map((b) => ({
            id: b.badge_id,
            name: b.badge_name,
            category: b.category,
            earned_at: b.earned_at,
          })),
        };

        return { member };
      } catch (e) {
        return { error: e instanceof Error ? e.message : "Failed to load member" };
      }
    },
  );

/**
 * Creates a new member with a temporary password and complimentary Premium.
 * The member gets the normal verification email, and must change the
 * password on first sign-in (app_metadata.must_change_password).
 */
export const adminCreateComplimentaryMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { email: string; password: string; months: number; origin?: string }) => data)
  .handler(async ({ context, data }): Promise<{ ok: true; until: string } | { error: string }> => {
    try {
      await assertAdmin(context as any);
      const { isComplimentaryMonths, complimentaryUntil, MIN_TEMP_PASSWORD } = await import("@/lib/complimentary");
      const email = String(data.email ?? "").trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address." };
      if (String(data.password ?? "").length < MIN_TEMP_PASSWORD)
        return { error: `The temporary password needs at least ${MIN_TEMP_PASSWORD} characters.` };
      if (!isComplimentaryMonths(data.months)) return { error: "Choose 1, 2, 3, 6 or 12 months." };

      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: existing } = await supabaseAdmin.from("profiles").select("id").ilike("email", email).maybeSingle();
      if (existing) return { error: "This email already has an account. Use “Give free access” on their member card instead." };

      // Created directly with the email already confirmed: no verification
      // link is sent, so no link can ever point at a preview address. The
      // member signs in at https://smartygym.com/auth and must set their own
      // password first (must_change_password).
      const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
        email,
        password: data.password,
        email_confirm: true,
        app_metadata: { must_change_password: true, created_by_admin: true, complimentary_months: data.months },
      });
      if (createError) {
        if (/already|registered|exists/i.test(createError.message))
          return { error: "This email already has an account. Use “Give free access” on their member card instead." };
        return { error: createError.message };
      }
      const user = created.user;
      if (!user) return { error: "Failed to create member" };

      const until = complimentaryUntil(new Date(), data.months);
      const { error } = await supabaseAdmin.from("subscriptions").insert({
        user_id: user.id,
        provider: "admin_grant",
        status: "active",
        environment: "live",
        current_period_start: new Date().toISOString(),
        current_period_end: until.toISOString(),
      } as never);
      if (error) return { error: error.message };
      try {
        const { notifyAdmins } = await import("@/lib/admin-alert.server");
        await notifyAdmins({
          kind: "Member",
          title: "Complimentary member created",
          details: `The administrator created ${email} with ${data.months}-month complimentary Premium, active until ${until.toUTCString().slice(0, 16)}. The email is already confirmed; the member signs in at smartygym.com/auth with the temporary password.`,
          link: "https://smartygym.com/admin",
          dedupeKey: `complimentary-created-${user.id}`,
        });
      } catch {
        /* alerts never block the action */
      }
      return { ok: true, until: until.toISOString() };
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Failed to create member" };
    }
  });
