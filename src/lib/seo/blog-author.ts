/**
 * One place that ties every blog article to its author, Haris Falas, and to
 * SmartyGym: page titles, descriptions, key phrases, structured data and the
 * AI-readable site guide all read these helpers.
 */
import { ORG_ID, SITE_NAME, SITE_URL } from "@/lib/seo/site";

export const BLOG_AUTHOR_NAME = "Haris Falas";
export const BLOG_AUTHOR_URL = `${SITE_URL}/haris-falas`;
export const BLOG_AUTHOR_ID = `${BLOG_AUTHOR_URL}#person`;
export const BLOG_AUTHOR_ROLE = "Sports Scientist and Strength & Conditioning Coach";
export const BLOG_AUTHOR_BYLINE = `${BLOG_AUTHOR_NAME}, Sports Scientist, NSCA CSCS`;
export const BLOG_AUTHOR_BIO =
  "Sports Scientist and Strength & Conditioning Coach, NSCA CSCS. Founder of SmartyGym and author of the SmartyGym Blog.";

const TITLE_SUFFIX = `${BLOG_AUTHOR_NAME}, ${SITE_NAME}`;
const DESCRIPTION_SUFFIX = `By ${BLOG_AUTHOR_NAME}, Sports Scientist (CSCS), for ${SITE_NAME}.`;

/** True for a missing author or any spelling/casing of Haris Falas. */
export function isBlogAuthorHaris(authorName: string | null | undefined): boolean {
  return !authorName?.trim() || /haris\s+falas/i.test(authorName);
}

/** The article's own subject, without any site name already appended to it. */
export function articleTopic(title: string): string {
  return title
    .trim()
    .replace(/\s*[|·]\s*(?:by\s+)?haris\s+falas.*$/i, "")
    .replace(/\s*[|·]\s*smarty\s?gym(?:\s+blog)?\s*$/i, "")
    .trim();
}

/** Browser/search title: "<topic> | Haris Falas, SmartyGym". */
export function blogArticleTitle(article: { title: string; seo_title?: string | null }): string {
  const topic = articleTopic(article.seo_title?.trim() || article.title) || article.title.trim();
  return `${topic} | ${TITLE_SUFFIX}`;
}

/** Search description that always names the author and SmartyGym. */
export function blogArticleDescription(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (/haris\s+falas/i.test(clean)) return clean;
  if (!clean) return DESCRIPTION_SUFFIX;
  return `${/[.!?]$/.test(clean) ? clean : `${clean}.`} ${DESCRIPTION_SUFFIX}`;
}

/** The article's key phrases plus the author and brand, without duplicates. */
export function blogArticleKeywords(keywords: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const k of [...keywords, BLOG_AUTHOR_NAME, SITE_NAME]) {
    const value = k.trim();
    const key = value.toLowerCase();
    if (!value || seen.has(key)) continue;
    seen.add(key);
    out.push(value);
  }
  return out;
}

/** schema.org author node; Haris Falas always resolves to his one profile entity. */
export function blogAuthorSchema(authorName: string | null | undefined) {
  if (!isBlogAuthorHaris(authorName)) {
    return { "@type": "Person", name: authorName as string };
  }
  return {
    "@type": "Person",
    "@id": BLOG_AUTHOR_ID,
    name: BLOG_AUTHOR_NAME,
    jobTitle: BLOG_AUTHOR_ROLE,
    url: BLOG_AUTHOR_URL,
    sameAs: [BLOG_AUTHOR_URL, "https://hfsc.eu/"],
    worksFor: { "@id": ORG_ID },
  };
}

export interface AuthoredArticle {
  slug: string;
  title: string;
  published_at: string | null;
}

/** Article list for the author's profile page markup (ProfilePage.hasPart). */
export function authoredArticlesSchema(articles: readonly AuthoredArticle[]) {
  return articles.map((a) => ({
    "@type": "BlogPosting",
    headline: a.title.slice(0, 110),
    url: `${SITE_URL}/blog/${a.slug}`,
    ...(a.published_at ? { datePublished: new Date(a.published_at).toISOString() } : {}),
    author: { "@id": BLOG_AUTHOR_ID },
    publisher: { "@id": ORG_ID },
  }));
}

/** One line per article for the AI-readable site guide. */
export function blogArticleAttribution(authorName: string | null | undefined): string {
  const name = isBlogAuthorHaris(authorName) ? BLOG_AUTHOR_BYLINE : (authorName as string);
  return `Author: ${name} (${BLOG_AUTHOR_URL}) | Publisher: ${SITE_NAME}`;
}
