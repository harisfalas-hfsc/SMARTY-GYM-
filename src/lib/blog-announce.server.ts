import type { SupabaseClient } from "@supabase/supabase-js";
import {
  articleAnnouncementSummary, publishedArticlesAnnouncement,
  type ArticleAnnouncementResult, type PublishedArticle,
} from "@/lib/broadcast-content";

/**
 * Announces articles chosen in Admin, Blog: email and app notification are
 * independent, one combined message per member, repeats blocked by the
 * existing per-member dedupe. Separate from the weekly article job.
 */
export async function announceBlogArticles(
  db: SupabaseClient,
  ids: string[],
  channels: { email: boolean; inbox: boolean },
): Promise<ArticleAnnouncementResult & { summary: string }> {
  const result: ArticleAnnouncementResult = { articles: 0, inbox: 0, emails: 0, inboxRequested: channels.inbox, emailRequested: channels.email };
  const done = (r: ArticleAnnouncementResult) => ({ ...r, summary: articleAnnouncementSummary(r) });
  if (!channels.email && !channels.inbox) return done({ ...result, error: "Choose email, app notification or both." });

  const { getCronConfig, recordRun } = await import("@/lib/cron/jobs.server");
  const config = await getCronConfig(db, "blog-article-announcement");
  if (!config.enabled) return done({ ...result, disabled: true });

  const { data, error } = await db
    .from("blog_articles")
    .select("slug,title,excerpt,published_at")
    .in("id", ids)
    .eq("is_published", true)
    .order("published_at", { ascending: false });
  if (error) return done({ ...result, error: error.message });
  const articles = (data as PublishedArticle[] | null) ?? [];
  if (!articles.length) return done({ ...result, error: "Only visible articles can be announced. Make the article visible first." });
  result.articles = articles.length;

  const announcement = publishedArticlesAnnouncement(articles);
  const errors: string[] = [];
  if (channels.inbox) {
    try {
      const { notifyAllIds } = await import("@/lib/broadcast-notify.server");
      const sent = await notifyAllIds(db, {
        kind: "blog",
        title: announcement.heading,
        body: [announcement.body, announcement.workoutName, announcement.supportingText].filter(Boolean).join("\n\n"),
        dedupeKey: announcement.inboxDedupeKey,
      });
      result.inbox = sent.length;
      if (sent.length) {
        const { sendPushToUsers } = await import("@/lib/push-notify.server");
        await sendPushToUsers(db, sent, {
          title: announcement.heading,
          body: articles.length === 1 ? (articles[0]?.title ?? announcement.body) : announcement.body,
          path: new URL(announcement.buttonHref).pathname,
          tag: announcement.inboxDedupeKey,
        });
      }
    } catch (e) { errors.push(`App notification: ${e instanceof Error ? e.message : "failed"}`); }
  }
  if (channels.email) {
    try {
      const { sendBroadcastEmail } = await import("@/lib/broadcast-email.server");
      result.emails = await sendBroadcastEmail(db, announcement);
    } catch (e) { errors.push(`Email: ${e instanceof Error ? e.message : "failed"}`); }
  }
  if (errors.length) result.error = errors.join("; ");

  const out = done(result);
  await recordRun(db, {
    jobKey: "blog-article-announcement",
    status: result.error ? "failed" : result.inbox || result.emails ? "ok" : "skipped",
    changed: Boolean(result.inbox || result.emails),
    summary: out.summary,
    details: { added: articles.map((a) => a.title).slice(0, 50), ...(result.error ? { failures: errors } : {}) },
    trigger: "manual",
  });
  return out;
}
