import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  articleAnnouncementDestination, articleSetKey, publishedArticlesAnnouncement, wantsAnnouncementEmail,
} from "@/lib/broadcast-content";

type Row = Record<string, unknown>;

/** Minimal in-memory stand-in for the query builder the jobs use. */
function fakeDb(tables: Record<string, Row[]>) {
  return {
    from(table: string) {
      let rows = [...(tables[table] ?? [])];
      const q: any = {
        select: () => q,
        eq: (k: string, v: unknown) => { rows = rows.filter((r) => r[k] === v); return q; },
        neq: (k: string, v: unknown) => { rows = rows.filter((r) => r[k] !== v); return q; },
        gte: (k: string, v: string) => { rows = rows.filter((r) => String(r[k]) >= v); return q; },
        in: (k: string, v: unknown[]) => { rows = rows.filter((r) => v.includes(r[k])); return q; },
        order: () => q,
        limit: () => q,
        maybeSingle: async () => ({ data: rows[0] ?? null, error: null }),
        then: (ok: (v: { data: Row[]; error: null }) => unknown) => Promise.resolve({ data: rows, error: null }).then(ok),
      };
      return q;
    },
  } as never;
}

const sent: string[] = [];
vi.mock("@/lib/broadcast-email.server", () => ({
  sendBroadcastEmail: async (_db: unknown, a: { dedupeKey: string }) => { sent.push(a.dedupeKey); return 1; },
}));

const now = new Date().toISOString();
const article = (slug: string, origin: string): Row => ({ slug, title: slug, excerpt: "", origin, is_published: true, published_at: now, created_at: now });

describe("weekly article job and Admin articles stay separate", () => {
  beforeEach(() => { sent.length = 0; vi.unstubAllEnvs(); vi.stubEnv("LOVABLE_API_KEY", ""); });

  it("any number of Admin articles this week never stops the weekly article", async () => {
    const { runWeeklyBlogArticle } = await import("@/lib/cron/blog-generator.server");
    const db = fakeDb({ blog_articles: Array.from({ length: 10 }, (_, i) => article(`mine-${i}`, "admin")).concat(article("ordered", "commissioned")) });
    const r = await runWeeklyBlogArticle(db, { trigger: "schedule" });
    expect(r.summary).not.toMatch(/already published this week/);
  });

  it("the weekly job still refuses to post its own article twice in a week", async () => {
    const { runWeeklyBlogArticle } = await import("@/lib/cron/blog-generator.server");
    const r = await runWeeklyBlogArticle(fakeDb({ blog_articles: [article("auto", "weekly")] }), { trigger: "schedule" });
    expect(r.status).toBe("skipped");
    expect(r.summary).toMatch(/already published this week/);
  });

  it("the Sunday article email covers automatic articles only", async () => {
    const { runBlogEmailBroadcast } = await import("@/lib/cron/blog-email.server");
    const db = fakeDb({ blog_articles: [article("auto", "weekly"), article("ordered", "commissioned"), article("mine", "admin")] });
    await runBlogEmailBroadcast(db);
    expect(sent).toEqual(["new-article:auto", "new-article:ordered"]);
  });
});

describe("Admin article announcement", () => {
  const a = (n: number) => ({ slug: `s${n}`, title: `Title ${n}`, excerpt: `Summary ${n}` });

  it("one article links to itself and shares keys with the weekly path, so nobody gets it twice", () => {
    const one = publishedArticlesAnnouncement([a(1)]);
    expect(one.dedupeKey).toBe("new-article:s1");
    expect(one.inboxDedupeKey).toBe("blog:s1");
    expect(one.buttonHref).toBe("https://smartygym.com/blog/s1");
    expect(one.workoutName).toBe("Title 1");
  });

  it("ten articles make one message with the total, linking to the Blog", () => {
    const ten = publishedArticlesAnnouncement(Array.from({ length: 10 }, (_, i) => a(i)));
    expect(ten.body).toBe("10 new articles have been added to the SMARTYGYM blog!");
    expect(ten.workoutName?.split("\n")).toHaveLength(10);
    expect(ten.buttonHref).toBe("https://smartygym.com/blog");
    expect(articleAnnouncementDestination(ten.inboxDedupeKey)).toEqual({ slug: null });
    expect(publishedArticlesAnnouncement([a(1), a(1), a(2)]).body).toMatch(/^2 new/);
  });

  it("the same selection is never announced twice, a different one is", () => {
    expect(articleSetKey(["b", "a"])).toBe(articleSetKey(["a", "b", "a"]));
    expect(articleSetKey(["a", "b"])).not.toBe(articleSetKey(["a", "b", "c"]));
  });

  it("combined article emails respect the New article emails switch and use no long dashes", () => {
    const many = publishedArticlesAnnouncement([a(1), a(2)]);
    expect(wantsAnnouncementEmail({ email_new_articles: false }, many.dedupeKey)).toBe(false);
    expect(wantsAnnouncementEmail({ email_new_articles: true, email_new_workouts: false }, many.dedupeKey)).toBe(true);
    expect(JSON.stringify(many)).not.toMatch(/[—–]/);
  });
});
