/**
 * Brings an existing blog article up to the SmartyGym article standard: same
 * address, title, cover and date, with verified sources, sub-sections, a
 * coaching perspective and a conclusion. The previous text is always saved in
 * blog_article_revisions first, and a rewrite that fails the checks is refused.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  ARTICLE_STANDARD, UPGRADE_RULES, internalLinks, keepVerifiedExternalLinks, sourcesInstruction, standardGaps, wordCount,
  type ArticleSource,
} from "@/lib/blog/article-standard";

type DB = SupabaseClient;

export const UPGRADE_MODEL = "openai/gpt-6-astra";
/** Shorter than this is a brand statement, not an article: it is left as written. */
export const MIN_ARTICLE_WORDS = 250;

export interface UpgradeOutcome {
  slug: string;
  status: "upgraded" | "skipped" | "failed";
  detail: string;
  sources: number;
}

interface Row {
  id: string; slug: string; title: string; excerpt: string | null; content: string; category: string | null;
  is_published: boolean; focus_keyphrase: string | null; seo_keywords: string[] | null;
}

/** Why a rewritten article may not replace the current one. Empty means it may. */
export function upgradeProblems(before: string, after: string, sources: ArticleSource[]): string[] {
  const problems = standardGaps(after, { hasSources: sources.length > 0 });
  const words = wordCount(after);
  if (words < 900) problems.push(`only ${words} words`);
  if (words < wordCount(before) * 0.9) problems.push("shorter than the current article");
  const kept = new Set(internalLinks(after));
  const lost = internalLinks(before).filter((l) => !kept.has(l));
  if (lost.length) problems.push(`dropped internal links: ${lost.join(", ")}`);
  return problems;
}

async function write(prompt: string): Promise<string> {
  const { streamResponse } = await import("@lovable.dev/ai-gateway");
  const stream = await streamResponse({
    model: UPGRADE_MODEL,
    input: [{ role: "user", content: prompt }],
    text: {
      format: {
        type: "json_schema", name: "upgraded_article", strict: true,
        schema: { type: "object", additionalProperties: false, required: ["content"], properties: { content: { type: "string" } } },
      },
    },
  });
  let text = "";
  let completed = false;
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") text += event.delta;
    else if (event.type === "response.completed") completed = true;
  }
  if (!completed) throw new Error("The writer stopped before finishing");
  const parsed = JSON.parse(text) as { content?: string };
  if (!parsed.content) throw new Error("The writer returned no article text");
  return parsed.content;
}

export async function upgradeArticleToStandard(
  db: DB,
  id: string,
  options: { force?: boolean; announceToSearch?: boolean } = {},
): Promise<UpgradeOutcome> {
  const { data, error } = await db
    .from("blog_articles")
    .select("id,slug,title,excerpt,content,category,is_published,focus_keyphrase,seo_keywords")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  const row = data as Row | null;
  if (!row) return { slug: "", status: "failed", detail: "Article not found", sources: 0 };
  const out = (status: UpgradeOutcome["status"], detail: string, sources = 0): UpgradeOutcome => ({ slug: row.slug, status, detail, sources });

  if (wordCount(row.content) < MIN_ARTICLE_WORDS) return out("skipped", "Short statement, left as written");
  if (!options.force) {
    const { count } = await db.from("blog_article_revisions").select("id", { count: "exact", head: true }).eq("article_id", row.id).eq("reason", "standard-upgrade");
    if ((count ?? 0) > 0) return out("skipped", "Already upgraded");
    if (!standardGaps(row.content, { hasSources: true }).length) return out("skipped", "Already meets the standard");
  }

  const { sourcesForUpgrade } = await import("@/lib/blog/research.server");
  const { VALID_PATHS, validateAndFixLinks, estimateReadTime } = await import("@/lib/cron/blog-generator.server");
  const { stripDashes } = await import("@/lib/blog/no-dashes");

  const headings = [...row.content.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => (m[1] ?? "").replace(/<[^>]*>/g, "")).join("; ");
  const sources = await sourcesForUpgrade(`${row.title}. ${row.excerpt ?? ""} ${headings}`, row.content);

  const base = `You are the editor for SmartyGym, a complete online gym created by Sports Scientist and Strength and Conditioning Coach Haris Falas. The article below is published under his name. Upgrade it to the SmartyGym article standard.

${UPGRADE_RULES}

${ARTICLE_STANDARD}

PRIMARY KEYWORD TO KEEP: ${row.focus_keyphrase || "choose the phrase the current title targets"}
SECONDARY KEYWORDS ALREADY TARGETED: ${(row.seo_keywords ?? []).join(", ") || "none recorded, choose 5 to 8"}

INTERNAL LINKS: keep the existing ones; you may add links only from this list: ${VALID_PATHS.join(", ")}

${sourcesInstruction(sources)}

TITLE (do not repeat it in the body): ${row.title}
CURRENT ARTICLE HTML:
${row.content}

Return JSON with one field, "content": the complete upgraded article HTML.`;

  let content = "";
  let problems: string[] = ["not written"];
  for (let attempt = 1; attempt <= 2 && problems.length; attempt++) {
    const prompt = attempt === 1 ? base : `${base}\n\nYour previous version was refused for these reasons, fix every one: ${problems.join("; ")}.`;
    try {
      const raw = await write(prompt);
      // Links the article already had stay valid; any other internal address must be on the approved list.
      const existing = new Set(internalLinks(row.content));
      const linked = stripDashes(raw).replace(/<a\s+([^>]*?)>([\s\S]*?)<\/a>/gi, (full, attrs: string, inner: string) => {
        const href = /href=["']([^"']*)["']/i.exec(attrs)?.[1] ?? "";
        return href.startsWith("/") && existing.has(href.replace(/\/+$/, "") || "/") ? full : validateAndFixLinks(full) === full ? full : inner;
      });
      content = keepVerifiedExternalLinks(linked, sources.map((s) => s.url));
      problems = upgradeProblems(row.content, content, sources);
    } catch (e) {
      problems = [e instanceof Error ? e.message : String(e)];
    }
  }
  if (problems.length) return out("failed", problems.join("; "), sources.length);

  const { error: backupError } = await db.from("blog_article_revisions").insert({
    article_id: row.id, reason: "standard-upgrade", title: row.title, excerpt: row.excerpt, content: row.content, sources_used: sources.length,
  });
  if (backupError) return out("failed", `Safety copy failed: ${backupError.message}`, sources.length);
  const { error: saveError } = await db
    .from("blog_articles")
    .update({ content, read_time: estimateReadTime(content), updated_at: new Date().toISOString() })
    .eq("id", row.id);
  if (saveError) return out("failed", saveError.message, sources.length);

  if (options.announceToSearch && row.is_published) {
    try {
      const { optimizeArticles } = await import("@/lib/seo/article-optimizer.server");
      await optimizeArticles(db, { slug: row.slug });
      const { submitToIndexNow } = await import("@/lib/seo/indexnow.server");
      await submitToIndexNow([`/blog/${row.slug}`]);
    } catch (e) {
      console.error("[blog upgrade] search refresh failed", e);
    }
  }
  return out("upgraded", `${wordCount(content)} words, ${sources.length} verified source(s)`, sources.length);
}
