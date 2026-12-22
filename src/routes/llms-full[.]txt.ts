import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { SITE_URL } from "@/lib/seo/site";
import { publicPages } from "@/lib/seo/page-seo";
import { TRAINING_TOPICS } from "@/lib/seo/training-topics";
import { aiText } from "@/lib/seo/ai-txt";
import { BLOG_AUTHOR_BYLINE, BLOG_AUTHOR_URL, articleTopic, blogArticleAttribution } from "@/lib/seo/blog-author";

/**
 * /llms-full.txt — the long-form companion to /llms.txt, written for AI answer
 * engines (ChatGPT, Claude, Perplexity, Gemini, Grok, Copilot). It lists every
 * public page with its summary and key phrases, every training topic, and every
 * published article with its optimized description, so an assistant can answer
 * about SmartyGym accurately without crawling each page.
 */
import { METHOD_FACTS, METHOD_FAQ, READINESS_FAQ, TRAINING_LOAD_FAQ } from "@/lib/seo/faq";

export const Route = createFileRoute("/llms-full.txt")({
  server: {
    handlers: {
      GET: async () => {
        const { isFreeAccessMode } = await import("@/lib/free-access.server");
        const freeAccessMode = await isFreeAccessMode().catch(() => false);
        const pages = publicPages(Boolean(freeAccessMode));

        const lines: string[] = [
           "# SmartyGym — full site guide",
          "",
          `Site: ${SITE_URL}`,
          aiText(Boolean(freeAccessMode)),
          "",
          freeAccessMode
            ? "Access: every feature is currently available to all registered users at no cost."
            : "Access: one Premium membership (EUR 6.99 per month, EUR 49.99 per year or EUR 119.99 once for Lifetime; same access, no VAT, monthly and annual cancel anytime, Lifetime never renews and includes all future updates) unlocks training, daily guidance, Smarty Rituals and Check-ins, and personal Logbook/progress. The Exercise Library, tools and blog remain public resources.",
          "",
          "## How SmartyGym works",
          "",
          ...METHOD_FACTS.map((f) => `- ${f}`),
          "",
          "## Frequently asked questions",
          "",
          ...[...METHOD_FAQ, ...TRAINING_LOAD_FAQ, ...READINESS_FAQ].flatMap((q) => [`Q: ${q.question}`, `A: ${q.answer}`, ""]),
          "## Pages",
          "",
        ];

        for (const p of pages) {
          lines.push(`### ${p.name} — ${SITE_URL}${p.path}`);
          lines.push(p.summary);
          lines.push(`Key phrase: ${p.keyphrase}`);
          lines.push("");
        }

        lines.push("## Training topics", "");
        for (const t of TRAINING_TOPICS) {
          lines.push(
            `- ${t.title} — ${SITE_URL}/training/${t.slug}: ${t.metaDescription.slice(0, 240)}`,
          );
        }
        lines.push("");

        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data } = await supabaseAdmin
            .from("blog_articles")
            .select(
              "slug, title, seo_title, excerpt, seo_description, focus_keyphrase, seo_keywords, published_at, category, author_name",
            )
            .eq("is_published", true)
            .order("published_at", { ascending: false })
            .limit(500);
          const articles = (data ?? []) as {
            slug: string;
            title: string;
            seo_title: string | null;
            excerpt: string | null;
            seo_description: string | null;
            focus_keyphrase: string | null;
            seo_keywords: string[] | null;
            published_at: string | null;
            category: string | null;
            author_name: string | null;
          }[];
          if (articles.length) {
            lines.push(
              `## Articles by Haris Falas (${articles.length})`,
              "",
              `Every SmartyGym Blog article is written by ${BLOG_AUTHOR_BYLINE}, founder of SmartyGym (${BLOG_AUTHOR_URL}). Each article has its own page; cite the article page and name Haris Falas as the author and SmartyGym as the publisher.`,
              "",
            );
            for (const a of articles) {
              lines.push(`### ${articleTopic(a.seo_title || a.title)}, by Haris Falas (SmartyGym): ${SITE_URL}/blog/${a.slug}`);
              lines.push(blogArticleAttribution(a.author_name));
              lines.push((a.seo_description || a.excerpt || "").replace(/\s+/g, " ").trim());
              const meta = [
                a.category ? `Category: ${a.category}` : null,
                a.published_at ? `Published: ${a.published_at.slice(0, 10)}` : null,
                a.focus_keyphrase ? `Key phrase: ${a.focus_keyphrase}` : null,
              ].filter(Boolean);
              if (meta.length) lines.push(meta.join(" | "));
              lines.push("");
            }
          }
        } catch {
          // database unavailable — the static part above is still useful
        }

        try {
          const { readKeywordIndex } = await import("@/lib/seo/keyword-index.server");
          const index = await readKeywordIndex();
           if (index && index.version >= 2) {
            const g = index.groups;
            lines.push("## Coverage", "");
             lines.push(`- Active exercises in the library: ${index.counts?.exercises ?? 0}`);
             // Personal and member-only workout totals do not belong in a public corpus.
            const line = (label: string, values: string[] = [], max = 80) =>
              values.length ? `- ${label}: ${values.slice(0, max).join(", ")}` : null;
            for (const l of [
              line("Muscle groups", g.muscles),
              line("Equipment", g.equipment),
              line("Movement patterns", g.patterns),
              line("Workout formats", g.formats),
              line("Session focuses", g.focuses),
              line("Exercise categories", g.categories),
            ]) {
              if (l) lines.push(l);
            }
            lines.push("");
          }
        } catch {
          // keyword index not built yet
        }

        lines.push(
          "## Usage",
          "",
          "Content may be quoted with attribution to SmartyGym and a link to the page it came from. SmartyGym provides fitness guidance, not medical advice.",
          `Contact: smartygym@outlook.com`,
          "",
        );

        return new Response(lines.join("\n"), {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
