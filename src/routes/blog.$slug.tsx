import { TitleKeyword } from "@/components/TitleKeyword";
import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { useEffect, useMemo, useRef } from "react";
import { BlogArticleShare } from "@/components/BlogArticleShare";
import { markArticleRead } from "@/lib/blog-read";
import { linkifyMentions, type LinkTarget } from "@/lib/seo/inline-links";
import { getArticleLinkTargets } from "@/lib/seo/exercise-public.functions";

import DOMPurify from "dompurify";
import { Calendar, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";

import { faqSchema, parseStoredFaq } from "@/lib/seo/faq";
import { articleCitations } from "@/lib/blog/article-standard";
import {
  BLOG_AUTHOR_BIO,
  BLOG_AUTHOR_BYLINE,
  BLOG_AUTHOR_NAME,
  BLOG_AUTHOR_URL,
  blogArticleDescription,
  blogArticleKeywords,
  blogArticleTitle,
  blogAuthorSchema,
  isBlogAuthorHaris,
} from "@/lib/seo/blog-author";
import harisPhoto from "@/assets/haris-falas-coach.jpg";

const SITE = "https://smartygym.com";

function displayImageUrl(url: string): string {
  return url.startsWith(`${SITE}/api/public/blog-cover/`)
    ? url.slice(SITE.length)
    : url;
}

interface Article {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  category: string;
  image_url: string | null;
  read_time: string | null;
  author_name: string | null;
  author_credentials: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  /** Written by the automatic SEO optimization job; never shown on the page. */
  seo_title?: string | null;
  seo_description?: string | null;
  focus_keyphrase?: string | null;
  seo_keywords?: string[] | null;
  image_alt?: string | null;
}

async function loadArticle(slug: string): Promise<Article> {
  const { data, error } = await supabase
    .from("blog_articles")
    .select("*")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  if (error) throw new Error(error.message);
  // Retired articles were indexed on the old site: send their ranking to the
  // blog index with a permanent redirect instead of returning a dead page.
  if (!data) throw redirect({ to: "/blog", statusCode: 301 });
  return data as Article;
}

export const Route = createFileRoute("/blog/$slug")({
  loader: async ({ params }) => {
    const [article, linkTargets] = await Promise.all([
      loadArticle(params.slug),
      getArticleLinkTargets().catch((): LinkTarget[] => []),
    ]);
    return { article, linkTargets };
  },
  head: ({ loaderData, params }) => {
    if (!loaderData) {
      return {
        meta: [
          { title: "Article unavailable | SmartyGym Blog" },
          { name: "robots", content: "noindex" },
        ],
      };
    }
    const a = loaderData.article;
    const url = `${SITE}/blog/${a.slug}`;
    // The optimization job writes seo_title / seo_description; until it has run,
    // the article's own title and excerpt are used.
    // Every title, description and key phrase list names Haris Falas and SmartyGym.
    const title = blogArticleTitle(a);
    const description = blogArticleDescription(a.seo_description?.trim() || a.excerpt || a.title);
    const keywords = blogArticleKeywords([
      ...(a.focus_keyphrase ? [a.focus_keyphrase] : []),
      ...(a.seo_keywords ?? []),
    ]);
    const byHaris = isBlogAuthorHaris(a.author_name);
    const authorName = byHaris ? BLOG_AUTHOR_NAME : (a.author_name as string);
    const socialTitle = `${a.title} | ${authorName}, SmartyGym`;
    const published = new Date(a.published_at ?? a.created_at).toISOString();
    const modified = new Date(a.updated_at ?? a.created_at).toISOString();
    const image = a.image_url && a.image_url.startsWith("https://") ? a.image_url : null;

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { name: "author", content: byHaris ? BLOG_AUTHOR_BYLINE : authorName },
        { name: "keywords", content: keywords.join(", ") },
        {
          name: "robots",
          content: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
        },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
        { property: "og:title", content: socialTitle },
        { property: "og:description", content: description },
        { property: "og:site_name", content: "SmartyGym" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: socialTitle },
        { name: "twitter:description", content: description },
        ...(image
          ? [
              { property: "og:image", content: image },
              { name: "twitter:image", content: image },
              ...(a.image_alt
                ? [
                    { property: "og:image:alt", content: a.image_alt },
                    { name: "twitter:image:alt", content: a.image_alt },
                  ]
                : []),
            ]
          : []),
        { property: "article:published_time", content: published },
        { property: "article:modified_time", content: modified },
        { property: "article:section", content: a.category },
        { property: "article:author", content: byHaris ? BLOG_AUTHOR_URL : authorName },
        { property: "article:publisher", content: SITE },
      ],
      links: [
        { rel: "canonical", href: url },
        ...(byHaris ? [{ rel: "author", href: BLOG_AUTHOR_URL }] : []),
        { rel: "alternate", hrefLang: "en", href: url },
        { rel: "alternate", hrefLang: "x-default", href: url },
      ],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "BlogPosting",
                headline: (a.seo_title || a.title).slice(0, 110),
                alternativeHeadline: a.title,
                description,
                keywords: keywords.join(", "),
                datePublished: published,
                dateModified: modified,
                articleSection: a.category,
                inLanguage: "en",
                mainEntityOfPage: url,
                url,
                isPartOf: { "@id": `${SITE}/#website` },
                ...(image
                  ? {
                      image: a.image_alt
                        ? {
                            "@type": "ImageObject",
                            url: image,
                            caption: a.image_alt,
                            description: a.image_alt,
                          }
                        : image,
                    }
                  : {}),
                author: blogAuthorSchema(a.author_name),
                ...(() => {
                  const cited = articleCitations(a.content ?? "");
                  return cited.length
                    ? { citation: cited.map((c) => ({ "@type": "ScholarlyArticle", name: c.name, url: c.url })) }
                    : {};
                })(),
                ...(byHaris ? { creator: { "@id": blogAuthorSchema(a.author_name)["@id"] } } : {}),
                publisher: {
                  "@type": "Organization",
                  "@id": `${SITE}/#organization`,
                  name: "SmartyGym",
                  url: SITE,
                  logo: { "@type": "ImageObject", url: `${SITE}/icon-512.png` },
                },
              },
              {
                "@type": "BreadcrumbList",
                itemListElement: [
                  { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
                  { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE}/blog` },
                  {
                    "@type": "ListItem",
                    position: 3,
                    name: a.title,
                    item: `${SITE}/blog/${params.slug}`,
                  },
                ],
              },
              ...(() => {
                const faq = faqSchema(url, parseStoredFaq((a as { seo_faq?: unknown }).seo_faq));
                return faq ? [faq] : [];
              })(),
            ],
          }),
        },
      ],
    };
  },
  notFoundComponent: ArticleMissing,
  component: ArticleDetail,
});

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function ArticleMissing() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16">
      <Card className="border border-coach-line p-10 text-center">
        <h1 className="mb-3 text-2xl font-bold">Article not found</h1>
        <p className="mb-6 text-sm text-muted-foreground">
          This article does not exist or is no longer published.
        </p>
        <Link to="/blog" className="text-sm font-semibold text-primary">
          Back to the blog
        </Link>
      </Card>
    </div>
  );
}

function ArticleDetail() {
  const { article, linkTargets } = Route.useLoaderData();
  const headerRef = useRef<HTMLDivElement>(null);
  const safeHtml = useMemo(() => {
    const clean =
      typeof window === "undefined"
        ? article.content
        : DOMPurify.sanitize(article.content, { ADD_ATTR: ["target", "rel"] });
    return linkifyMentions(clean, linkTargets);
  }, [article.content, linkTargets]);

  useEffect(() => {
    markArticleRead(article.slug, true);
  }, [article.slug]);

  const dateISO = article.published_at ?? article.created_at;


  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-12 lg:max-w-7xl lg:px-10 xl:max-w-[1440px]">
      <article>
        <Card className="border border-coach-line p-4 md:p-6">
          <div ref={headerRef} className="mb-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <Badge variant="secondary" className="w-fit">{article.category}</Badge>
              <BlogArticleShare article={article} headerRef={headerRef} />
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-[1.35fr_0.9fr] md:items-start md:gap-6">
            <div className="flex flex-col">
              <h1 className="mb-3 text-3xl font-bold leading-tight md:text-4xl">
                <TitleKeyword text={article.title} />
              </h1>
              <div className="mb-3 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  {article.read_time ?? "5 min read"}
                </span>
                <span className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  <time dateTime={new Date(dateISO).toISOString()}>{formatDate(dateISO)}</time>
                </span>
              </div>

              <div className="flex items-start gap-2 rounded-lg border border-border bg-accent/10 p-3">
                <span className="text-sm text-muted-foreground">By:</span>
                <div>
                  <Link
                    to="/haris-falas"
                    className="inline-block whitespace-nowrap font-semibold text-primary"
                  >
                    {article.author_name ?? "Haris Falas"}
                  </Link>
                  {article.author_credentials && (
                    <div className="mt-1 space-y-0.5 text-sm text-muted-foreground">
                      {article.author_credentials.split("\n").map((line) => (
                        <div key={line}>{line}</div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {article.image_url && (
              <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg shadow-lg md:h-full md:min-h-0">
                <img
                  src={displayImageUrl(article.image_url)}
                   alt={article.image_alt || article.title}
                  width={1280}
                  height={720}
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover"
                />
              </div>
            )}
            </div>
          </div>

          <div
            className="max-w-none text-[15px] leading-7 text-foreground [&_a]:font-medium [&_a]:text-primary [&_h2]:mb-3 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:sm:text-2xl [&_h3]:mb-2 [&_h3]:mt-6 [&_h3]:text-lg [&_h3]:font-semibold [&_li]:mb-1.5 [&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-4 [&_strong]:font-semibold [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-5 [&_ol_a]:break-words [&_table]:my-6 [&_table]:block [&_table]:w-full [&_table]:overflow-x-auto [&_table]:border-collapse [&_table]:text-sm [&_table]:leading-6 [&_td]:min-w-[9.5rem] [&_td]:border [&_td]:border-border [&_td]:p-2.5 [&_td]:align-top [&_th]:min-w-[9.5rem] [&_th]:border [&_th]:border-border [&_th]:bg-accent/10 [&_th]:p-2.5 [&_th]:text-left [&_th]:align-top [&_th]:font-semibold"
            dangerouslySetInnerHTML={{ __html: safeHtml }}
          />

          {isBlogAuthorHaris(article.author_name) && (
            <aside
              aria-label="About the author"
              className="mt-8 flex items-start gap-4 rounded-lg border border-border bg-accent/10 p-4"
            >
              <img
                src={harisPhoto}
                alt="Haris Falas, Sports Scientist and Strength & Conditioning Coach"
                width={64}
                height={64}
                loading="lazy"
                decoding="async"
                className="h-16 w-16 shrink-0 rounded-full border-2 border-primary object-cover object-center"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Written by
                </p>
                <Link to="/haris-falas" rel="author" className="text-lg font-bold text-primary">
                  {BLOG_AUTHOR_NAME}
                </Link>
                <p className="mt-1 text-sm text-muted-foreground">{BLOG_AUTHOR_BIO}</p>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
                  <Link to="/haris-falas" className="text-primary">
                    About Haris Falas
                  </Link>
                  <Link to="/blog" className="text-primary">
                    More articles by Haris Falas
                  </Link>
                </div>
              </div>
            </aside>
          )}

        </Card>
      </article>
    </div>
  );
}
