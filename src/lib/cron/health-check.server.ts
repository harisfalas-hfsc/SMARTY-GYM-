import type { SupabaseClient } from "@supabase/supabase-js";
import type { CronJobConfig } from "@/lib/cron/jobs.server";
import { localDateISO } from "@/lib/wod-cycle";
import { coverAnswer, type CoverAnswer } from "@/lib/cron/cover-check";

type DB = SupabaseClient;

export type CheckStatus = "pass" | "warn" | "fail";

export interface HealthCheckItem {
  number: number;
  key: string;
  label: string;
  status: CheckStatus;
  detail: string;
}

export interface HealthReport {
  startedAt: string;
  finishedAt: string;
  durationSec: number;
  trigger: "schedule" | "manual";
  items: HealthCheckItem[];
  passed: number;
  warned: number;
  failed: number;
  status: "ok" | "failed";
  summary: string;
  emailed: boolean;
  recipient: string;
}

export { HEALTH_CHECKS, DEFAULT_HEALTH_RECIPIENT } from "@/lib/cron/health-checks";
import { HEALTH_CHECKS, DEFAULT_HEALTH_RECIPIENT } from "@/lib/cron/health-checks";

const SITE_BASE_URL = "https://smartygym.com";

function enabledKeys(config?: CronJobConfig): Set<string> {
  const raw = config?.content?.checks;
  if (!Array.isArray(raw) || raw.length === 0) return new Set(HEALTH_CHECKS.map((c) => c.key));
  return new Set(raw.map((k) => String(k)));
}

export function healthRecipient(config?: CronJobConfig): string {
  const raw = config?.content?.recipient;
  const email = typeof raw === "string" ? raw.trim() : "";
  return email || DEFAULT_HEALTH_RECIPIENT;
}

/** A single check that has not answered by then is reported as failed instead of holding up the report. */
const CHECK_TIMEOUT_MS = 20_000;

const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

async function countRows(db: DB, table: string): Promise<number> {
  const { count, error } = await db.from(table).select("*", { count: "exact", head: true });
  if (error) throw new Error(error.message);
  return count ?? 0;
}

async function since24h(db: DB, table: string, column = "created_at"): Promise<number> {
  const from = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { count, error } = await db
    .from(table)
    .select("*", { count: "exact", head: true })
    .gte(column, from);
  if (error) throw new Error(error.message);
  return count ?? 0;
}

/**
 * Runs the full nightly system check. Never throws — a failing check becomes a
 * "fail" line in the report so the email always goes out.
 */
export async function runHealthCheck(
  db: DB,
  options: {
    config?: CronJobConfig;
    trigger: "schedule" | "manual";
    /** Run only these checks (used for live step-by-step runs in the admin panel). */
    only?: string[];
    /** Skip the email (the caller emails the combined report itself). */
    skipEmail?: boolean;
  },
): Promise<HealthReport> {
  const startedAt = new Date();
  const on = options.only ? new Set(options.only) : enabledKeys(options.config);
  // Every check runs at the same time and keeps its place in the report, so the
  // whole audit finishes in a few seconds instead of the sum of all checks.
  const slots: (HealthCheckItem | null)[] = [];
  const pending: Promise<void>[] = [];

  const run = (key: string, fn: () => Promise<[CheckStatus, string]>): void => {
    if (!on.has(key)) return;
    const slot = slots.push(null) - 1;
    const label = HEALTH_CHECKS.find((c) => c.key === key)?.label ?? key;
    const put = (status: CheckStatus, detail: string) => {
      if (!slots[slot]) slots[slot] = { number: slot + 1, key, label, status, detail };
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<void>((resolve) => {
      timer = setTimeout(() => {
        put("fail", `No answer within ${CHECK_TIMEOUT_MS / 1000} seconds.`);
        resolve();
      }, CHECK_TIMEOUT_MS);
    });
    const work = fn()
      .then(([status, detail]) => put(status, detail))
      .catch((e) => put("fail", msg(e)));
    pending.push(Promise.race([work, timeout]).finally(() => clearTimeout(timer)));
  };

  run("database", async () => {
    const { error } = await db.from("app_settings").select("key").limit(1);
    if (error) return ["fail", `Database read failed: ${error.message}`];
    return ["pass", "Database answered a read request normally."];
  });

  run("tables", async () => {
    const tables = [
      "profiles",
      "workouts",
      "exercises",
      "subscriptions",
      "notifications",
      "community_comments",
      "community_ratings",
      "support_threads",
      "workout_results",
      "user_progress",
      "set_logs",
    ];
    const bad: string[] = [];
    for (const t of tables) {
      const { error } = await db.from(t).select("*", { count: "exact", head: true });
      if (error) bad.push(`${t} (${error.message})`);
    }
    if (bad.length) return ["fail", `Unreadable: ${bad.join(", ")}`];
    return ["pass", `All ${tables.length} key tables readable.`];
  });

  run("library", async () => {
    const total = await countRows(db, "exercises");
    const { count: missing } = await db
      .from("exercises")
      .select("*", { count: "exact", head: true })
      .is("gif_path", null)
      .eq("is_active", true);
    if (total === 0) return ["fail", "The exercise library is empty."];
    const withoutMedia = missing ?? 0;
    if (withoutMedia > 0)
      return ["warn", `${total} exercises, ${withoutMedia} active exercise(s) without media.`];
    return ["pass", `${total} exercises, every active exercise has media.`];
  });

  run("media", async () => {
    const { data } = await db
      .from("exercises")
      .select("id,gif_path")
      .not("gif_path", "is", null)
      .eq("is_active", true)
      .limit(1);
    const row = ((data as { id: string; gif_path: string }[] | null) ?? [])[0];
    if (!row) return ["warn", "No exercise with media to test."];
    const { data: signed, error } = await db.storage
      .from("exercise-library")
      .createSignedUrl(row.gif_path, 120);
    if (error || !signed?.signedUrl)
      return ["fail", `Could not create a media link: ${error?.message ?? "no URL returned"}`];
    const res = await fetch(signed.signedUrl, { method: "GET" });
    if (!res.ok)
      return [
        "fail",
        `Media file did not load (HTTP ${res.status}) — player images would be blank.`,
      ];
    const size = Number(res.headers.get("content-length") ?? 0);
    return ["pass", `Media link works (HTTP 200${size ? `, ${Math.round(size / 1024)} KB` : ""}).`];
  });

  run("blogimages", async () => {
    // Every published article must have a cover that actually loads.
    const { data } = await db
      .from("blog_articles")
      .select("slug,image_url")
      .eq("is_published", true);
    const rows = (data as { slug: string; image_url: string | null }[] | null) ?? [];
    if (rows.length === 0) return ["warn", "No published articles to check."];

    const missing = rows.filter((r) => !r.image_url).map((r) => r.slug);
    const withImage = rows.filter((r) => r.image_url) as { slug: string; image_url: string }[];

    // Check a rolling sample so the nightly run stays fast but covers everything over time.
    const day = new Date().getUTCDate();
    const sample = withImage.filter((_, i) => i % 7 === day % 7).slice(0, 8);
    // All sampled covers are asked at the same time and none is downloaded, so
    // the check answers in a second or two however large the pictures are.
    const answers = await Promise.all(
      sample.map(async (row): Promise<CoverAnswer | "cover file missing"> => {
        // Covers we host ourselves are checked in storage, so the result does
        // not depend on which site is currently answering on the public domain.
        const match = row.image_url.match(/\/api\/public\/blog-cover\/([^/?#]+)$/);
        if (!match) return coverAnswer(row.image_url);
        try {
          const file = decodeURIComponent(match[1] as string);
          const { data: signed, error } = await db.storage
            .from("blog-images")
            .createSignedUrl(file, 120);
          if (error || !signed?.signedUrl) return "cover file missing";
          return await coverAnswer(signed.signedUrl);
        } catch {
          return "unreachable";
        }
      }),
    );
    const broken: string[] = [];
    let slow = 0;
    sample.forEach((row, i) => {
      const answer = answers[i] ?? "unreachable";
      if (answer === "slow") slow += 1;
      else if (answer !== "ok") broken.push(`${row.slug} (${answer})`);
    });

    if (missing.length > 0 || broken.length > 0) {
      const parts = [
        missing.length
          ? `${missing.length} article(s) with no cover: ${missing.slice(0, 3).join(", ")}`
          : "",
        broken.length ? `broken cover(s): ${broken.slice(0, 3).join(", ")}` : "",
      ].filter(Boolean);
      return ["fail", `Blog covers need attention — ${parts.join("; ")}.`];
    }
    if (slow > 0)
      return [
        "warn",
        `All ${rows.length} published articles have a cover; ${slow} of ${sample.length} sampled picture(s) were slow to answer and will be checked again.`,
      ];
    return [
      "pass",
      `All ${rows.length} published articles have a cover (${sample.length} verified tonight).`,
    ];
  });

  run("ai", async () => {
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) return ["fail", "AI key is not configured — no member can generate a workout."];
    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [{ role: "user", content: "ping" }],
        max_tokens: 1,
      }),
    });
    if (res.ok) return ["pass", "Workout generation is available (AI answered normally)."];
    if (res.status === 402)
      return [
        "fail",
        "OUT OF AI CREDITS — members cannot generate workouts until credits are topped up.",
      ];
    if (res.status === 403)
      return ["fail", "AI is blocked for this workspace (limit reached or AI disabled)."];
    if (res.status === 429) return ["warn", "AI is rate limited right now (temporary)."];
    return ["fail", `AI request failed with HTTP ${res.status}.`];
  });

  run("wod", async () => {
    const today = localDateISO(new Date());
    const { count } = await db
      .from("workouts")
      .select("*", { count: "exact", head: true })
      .eq("is_wod", true)
      .eq("wod_date", today);
    const { count: subscribers } = await db
      .from("profiles")
      .select("*", { count: "exact", head: true })
      .eq("auto_workout_enabled", true);
    const built = count ?? 0;
    const detail = `${built} Workout of the Day session(s) for ${today} · ${subscribers ?? 0} member(s) on auto-delivery.`;
    if ((subscribers ?? 0) > 0 && built === 0) return ["warn", `${detail} None built yet today.`];
    return ["pass", detail];
  });

  run("email", async () => {
    if (!process.env["LOVABLE_API_KEY"])
      return ["fail", "Email cannot be sent — the mail key is missing."];
    return ["pass", "Email sender configured (this report itself proves delivery)."];
  });

  run("jobs", async () => {
    const { getCronConfigs } = await import("@/lib/cron/jobs.server");
    const configs = await getCronConfigs(db);
    const off = Object.values(configs)
      .filter((c) => !c.enabled)
      .map((c) => c.key);
    const { data: runs } = await db
      .from("cron_runs")
      .select("job_key,status,ran_at")
      .gte("ran_at", new Date(Date.now() - 24 * 3600 * 1000).toISOString())
      .limit(200);
    const rows = (runs as { job_key: string; status: string; ran_at: string }[] | null) ?? [];
    // Only each job's most recent run counts: a failure that has since been
    // followed by a successful run is already fixed.
    const latest = new Map<string, { job_key: string; status: string; ran_at: string }>();
    for (const r of rows) {
      const prev = latest.get(r.job_key);
      if (!prev || prev.ran_at < r.ran_at) latest.set(r.job_key, r);
    }
    // A health-check run is marked "failed" whenever any check below fails, so
    // counting it here would make yesterday's report fail today's report for
    // ever. Every other check in this email already covers what it reports.
    const failed = [...latest.values()].filter(
      (r) => r.status === "failed" && r.job_key !== "health-check",
    );
    const parts = [`${rows.length} job run(s) in the last 24h`];
    if (off.length) parts.push(`switched off: ${off.join(", ")}`);
    if (failed.length) {
      parts.push(`${failed.length} failed run(s): ${failed.map((f) => f.job_key).join(", ")}`);
      return ["fail", parts.join(" · ")];
    }
    return [off.length ? "warn" : "pass", parts.join(" · ")];
  });

  run("pages", async () => {
    const paths = [
      "/",
      "/how-it-works",
      "/pricing",
      "/faq",
      "/about",
      "/exercise-library",
      "/tools",
      "/training",
      "/community",
      "/contact",
      "/sitemap.xml",
      "/llms.txt",
      "/api/public/health",
    ];
    const bad: string[] = [];
    for (const p of paths) {
      try {
        const res = await fetch(`${SITE_BASE_URL}${p}`, { method: "GET" });
        if (!res.ok) bad.push(`${p} → HTTP ${res.status}`);
      } catch (e) {
        bad.push(`${p} → ${msg(e)}`);
      }
    }
    if (bad.length) return ["fail", `Not loading: ${bad.join(", ")}`];
    return ["pass", `All ${paths.length} public pages returned HTTP 200.`];
  });

  run("sharing", async () => {
    const { data } = await db
      .from("workouts")
      .select("id")
      .eq("is_shared", true)
      .order("shared_at", { ascending: false })
      .limit(1);
    const row = ((data as { id: string }[] | null) ?? [])[0];
    if (!row) return ["warn", "No shared workout to test yet."];
    const res = await fetch(`${SITE_BASE_URL}/w/${row.id}`, { method: "GET" });
    if (!res.ok) return ["fail", `Share link /w/${row.id} returned HTTP ${res.status}.`];
    return ["pass", "Share links open correctly."];
  });

  run("memberdata", async () => {
    const bad: string[] = [];
    const checks: [string, () => PromiseLike<{ error: { message: string } | null }>][] = [
      ["logbook", () => db.from("workouts").select("id,scheduled_at,completed_at").limit(1)],
      ["progress", () => db.from("user_progress").select("user_id,score").limit(1)],
      ["player", () => db.from("set_logs").select("id,workout_id,metric").limit(1)],
      ["performance", () => db.from("workout_results").select("id,rpe,attempt").limit(1)],
      ["awards", () => db.from("user_badges").select("id,badge_id").limit(1)],
      ["messages", () => db.from("support_messages").select("id,thread_id").limit(1)],
      ["notifications", () => db.from("notifications").select("id,kind").limit(1)],
    ];
    for (const [name, q] of checks) {
      const { error } = await q();
      if (error) bad.push(`${name} (${error.message})`);
    }
    if (bad.length) return ["fail", `Broken data paths: ${bad.join(", ")}`];
    return ["pass", "Logbook, progress, player, performance, awards, messages all readable."];
  });

  run("overdue", async () => {
    const { getCronConfigs } = await import("@/lib/cron/jobs.server");
    const { CRON_JOB_BY_KEY } = await import("@/lib/cron/registry");
    const configs = await getCronConfigs(db);
    const now = Date.now();
    const late: string[] = [];
    const failedRecently: string[] = [];
    const checked: string[] = [];
    // last_run_on only moves on success, so a job that ran on schedule but
    // failed would look "overdue". Consider the latest attempt from cron_runs
    // too; a recent failed attempt is reported as failed, not overdue.
    const { data: attempts } = await db
      .from("cron_runs")
      .select("job_key,status,ran_at")
      .gte("ran_at", new Date(now - 10 * 86400000).toISOString())
      .order("ran_at", { ascending: false })
      .limit(500);
    const latestAttempt = new Map<string, { status: string; ran_at: string }>();
    for (const r of (attempts as { job_key: string; status: string; ran_at: string }[] | null) ??
      []) {
      if (!latestAttempt.has(r.job_key))
        latestAttempt.set(r.job_key, { status: r.status, ran_at: r.ran_at });
    }
    // A newly added job has no saved row and no attempts yet: it is waiting
    // for its first scheduled slot, which is not the same as being overdue.
    const { data: savedRows } = await db.from("cron_jobs").select("key,updated_at");
    const savedAt = new Map(
      ((savedRows as { key: string; updated_at: string | null }[] | null) ?? []).map((r) => [
        String(r.key),
        r.updated_at ? Date.parse(r.updated_at) : 0,
      ]),
    );
    const waiting: string[] = [];
    for (const c of Object.values(configs)) {
      const def = CRON_JOB_BY_KEY[c.key];
      if (!c.enabled || !def || (def.timing !== "fixed" && def.timing !== "weekly")) continue;
      if (c.key === "health-check") continue;
      checked.push(def.label);
      const maxDays = def.timing === "weekly" ? 8 : 2;
      const lastSuccess = c.last_run_on ? Date.parse(`${c.last_run_on}T00:00:00Z`) : 0;
      const attempt = latestAttempt.get(c.key);
      const lastAttempt = attempt ? Date.parse(attempt.ran_at) : 0;
      const last = Math.max(lastSuccess, lastAttempt);
      const savedTime = savedAt.get(c.key);
      if (!last && (savedTime === undefined || now - savedTime <= maxDays * 86400000)) {
        waiting.push(def.label);
      } else if (!last || now - last > maxDays * 86400000) {
        late.push(`${def.label} (last run ${c.last_run_on ?? "never"})`);
      } else if (attempt && attempt.status === "failed" && lastAttempt >= lastSuccess) {
        failedRecently.push(`${def.label} (ran on time but failed)`);
      }
    }
    if (late.length) return ["fail", `Overdue: ${late.join(", ")}`];
    if (failedRecently.length)
      return ["warn", `Ran on time; latest run failed: ${failedRecently.join(", ")}`];
    const pending = waiting.length ? ` · waiting for first run: ${waiting.join(", ")}` : "";
    return ["pass", `${checked.length - waiting.length} scheduled job(s) ran on time${pending}.`];
  });

  run("generation", async () => {
    const from = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { data: failedRows } = await db
      .from("workout_generation_failures")
      .select("user_id,reason")
      .gte("occurred_at", from)
      .limit(100);
    const failures = (failedRows as { user_id: string | null; reason: string }[] | null) ?? [];
    const { count: stuck } = await db
      .from("workout_generation_requests")
      .select("*", { count: "exact", head: true })
      .not("status", "in", "(ready,failed)")
      .lt("updated_at", new Date(Date.now() - 3600 * 1000).toISOString());
    const { count: reqFailed } = await db
      .from("workout_generation_requests")
      .select("*", { count: "exact", head: true })
      .eq("status", "failed")
      // Counted by when the member asked, so an old failure that the recovery
      // job looks at again is not reported as a new one every day.
      .gte("created_at", from);
    const { count: made } = await db
      .from("workout_generation_requests")
      .select("*", { count: "exact", head: true })
      .eq("status", "ready")
      .gte("updated_at", from);
    const members = new Set(failures.map((f) => f.user_id).filter(Boolean)).size;
    const parts = [`${made ?? 0} workout(s) generated in 24h`];
    if (failures.length || reqFailed)
      parts.push(
        `${Math.max(failures.length, reqFailed ?? 0)} failure(s) affecting ${members} member(s)${failures[0] ? ` — latest: ${failures[0].reason}` : ""}`,
      );
    if (stuck) parts.push(`${stuck} request(s) stuck for over 1 hour`);
    if (stuck || reqFailed || failures.length) return ["fail", parts.join(" · ")];
    return ["pass", `${parts[0]} · no failures, nothing stuck.`];
  });

  run("payments", async () => {
    const { data: mode } = await db
      .from("app_settings")
      .select("value")
      .eq("key", "free_access_mode")
      .maybeSingle();
    const free = (mode as { value: unknown } | null)?.value === true;
    const { data: subs, error } = await db.from("subscriptions").select("status");
    if (error) return ["fail", `Subscriptions unreadable: ${error.message}`];
    const rows = (subs as { status: string }[] | null) ?? [];
    const active = rows.filter((r) => r.status === "active" || r.status === "trialing").length;
    const bad = rows.filter((r) => ["past_due", "unpaid", "incomplete"].includes(r.status)).length;
    const from = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { count: payErr } = await db
      .from("error_events")
      .select("*", { count: "exact", head: true })
      .gte("created_at", from)
      .or(
        "source.ilike.%pay%,source.ilike.%stripe%,source.ilike.%checkout%,source.ilike.%subscri%",
      );
    const detail = `Free mode: ${free ? "ON (premium access is free)" : "OFF (active paid membership required)"} · ${active} active subscription(s) · ${bad} past-due/unpaid · ${payErr ?? 0} payment error(s) in 24h.`;
    if (payErr) return ["fail", detail];
    if (bad) return ["warn", detail];
    return ["pass", detail];
  });

  run("ritual", async () => {
    const { count } = await db.from("smarty_rituals").select("*", { count: "exact", head: true });
    const { data: anchor } = await db
      .from("app_settings")
      .select("value")
      .eq("key", "ritual_anchor_date")
      .maybeSingle();
    if (!count) return ["fail", "No rituals stored — the Smarty Ritual page would be empty."];
    if (!anchor) return ["fail", "Ritual start date is missing — today's ritual cannot be chosen."];
    return ["pass", `${count} rituals in rotation; today's ritual resolves.`];
  });

  run("features", async () => {
    const bad: string[] = [];
    const q: [
      string,
      () => PromiseLike<{ error: { message: string } | null; count?: number | null }>,
    ][] = [
      [
        "Community",
        () =>
          db
            .from("workouts")
            .select("id", { count: "exact", head: true })
            .eq("is_shared", true)
            .eq("community_hidden", false),
      ],
      [
        "Community comments",
        () => db.from("community_comments").select("id", { count: "exact", head: true }),
      ],
      [
        "Blog",
        () =>
          db
            .from("blog_articles")
            .select("id", { count: "exact", head: true })
            .eq("is_published", true),
      ],
      [
        "Exercise Library",
        () =>
          db.from("exercises").select("id", { count: "exact", head: true }).eq("is_active", true),
      ],
    ];
    const counts: string[] = [];
    for (const [name, fn] of q) {
      const r = await fn();
      if (r.error) bad.push(`${name} (${r.error.message})`);
      else counts.push(`${name} ${r.count ?? 0}`);
    }
    for (const p of [
      "/shared-workouts",
      "/smarty-ritual",
      "/smarty-checkins",
      "/blog",
      "/create-your-own-workout",
    ]) {
      try {
        const res = await fetch(`${SITE_BASE_URL}${p}`, { method: "GET" });
        if (!res.ok) bad.push(`${p} → HTTP ${res.status}`);
      } catch (e) {
        bad.push(`${p} → ${msg(e)}`);
      }
    }
    if (bad.length) return ["fail", `Problems: ${bad.join(", ")}`];
    return ["pass", `All feature pages load · ${counts.join(" · ")}.`];
  });

  run("support", async () => {
    const { count } = await db
      .from("support_threads")
      .select("*", { count: "exact", head: true })
      .eq("admin_unread", true)
      .lt("last_message_at", new Date(Date.now() - 24 * 3600 * 1000).toISOString());
    const waiting = count ?? 0;
    if (waiting > 0) return ["warn", `${waiting} member message(s) waiting more than 24 hours.`];
    return ["pass", "No member message waiting longer than 24 hours."];
  });

  run("errors", async () => {
    const from = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { data, count } = await db
      .from("error_events")
      .select("message,route,occurrences,source", { count: "exact" })
      .gte("created_at", from)
      .order("occurrences", { ascending: false })
      .limit(50);
    const rows = (data as { message: string; route: string | null }[] | null) ?? [];
    const total = count ?? 0;
    if (total === 0) return ["pass", "No errors recorded in the last 24 hours."];
    const bySource = new Map<string, number>();
    for (const r of rows as { source?: string | null }[])
      bySource.set(r.source ?? "other", (bySource.get(r.source ?? "other") ?? 0) + 1);
    const top = rows
      .slice(0, 5)
      .map((r) => `${r.message}${r.route ? ` (${r.route})` : ""}`)
      .join(" | ");
    return [
      total > 20 ? "fail" : "warn",
      `${total} error(s) in 24h (${[...bySource].map(([k, v]) => `${k}: ${v}`).join(", ")}). Most frequent: ${top}`,
    ];
  });

  run("activity", async () => {
    const [signups, generated, completed, sessions] = await Promise.all([
      since24h(db, "profiles"),
      since24h(db, "workouts"),
      since24h(db, "workout_results", "performed_at"),
      since24h(db, "generation_sessions"),
    ]);
    return [
      "pass",
      `${signups} new member(s) · ${generated} workout(s) created · ${completed} session(s) logged · ${sessions} generation session(s).`,
    ];
  });

  await Promise.all(pending);
  const items = slots.filter((item): item is HealthCheckItem => item !== null);
  const report = buildReport(items, startedAt, options.trigger, healthRecipient(options.config));
  if (!options.skipEmail) report.emailed = await emailReport(report);
  return report;
}

/** Combines check results into a report (numbers each line in order). */
export function buildReport(
  rawItems: HealthCheckItem[],
  startedAt: Date,
  trigger: "schedule" | "manual",
  recipient: string,
): HealthReport {
  const items = rawItems.map((it, i) => ({ ...it, number: i + 1 }));
  const finishedAt = new Date();
  const passed = items.filter((i) => i.status === "pass").length;
  const warned = items.filter((i) => i.status === "warn").length;
  const failed = items.filter((i) => i.status === "fail").length;
  const summary = `${passed} of ${items.length} checks passed${warned ? `, ${warned} warning${warned === 1 ? "" : "s"}` : ""}${failed ? `, ${failed} failure${failed === 1 ? "" : "s"}` : ""}.`;

  const report: HealthReport = {
    startedAt: startedAt.toISOString(),
    finishedAt: finishedAt.toISOString(),
    durationSec: Math.max(1, Math.round((finishedAt.getTime() - startedAt.getTime()) / 1000)),
    trigger,
    items,
    passed,
    warned,
    failed,
    status: failed ? "failed" : "ok",
    summary,
    emailed: false,
    recipient,
  };
  return report;
}

export async function emailReport(report: HealthReport): Promise<boolean> {
  try {
    const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
    await sendTemplateEmail("health-report", report.recipient, {
      templateData: {
        startedAt: report.startedAt,
        finishedAt: report.finishedAt,
        durationSec: report.durationSec,
        trigger: report.trigger,
        summary: report.summary,
        passed: report.passed,
        warned: report.warned,
        failed: report.failed,
        total: report.items.length,
        items: report.items,
      },
      idempotencyKey: `health-report:${report.trigger === "manual" ? report.startedAt : report.startedAt.slice(0, 13)}:${report.trigger}`,
    });
    return true;
  } catch (e) {
    console.error("[cron/health] report email failed", e);
    return false;
  }
}
