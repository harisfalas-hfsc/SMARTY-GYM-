/**
 * The one editorial and search standard for every SmartyGym article, whoever
 * writes it: the weekly job, an on-demand article or an AI draft in Admin.
 */

export interface ArticleSource {
  n: number;
  url: string;
  title: string;
  authors: string;
  journal: string;
  year: string;
  abstract: string;
}

export const ARTICLE_STANDARD = [
  "EDITORIAL AND SEO STANDARD (applies to every SmartyGym article):",
  "- Choose one primary keyword phrase people really search for. Use it in the title, the first paragraph, one <h2> and the conclusion. Add 5 to 8 secondary keyword phrases, each used naturally and at most twice. Never stuff keywords. Write every keyword with normal capitalisation inside sentences (HIIT, not hiit).",
  "- Structure: a short introduction that states the question, then <h2> sections with <h3> sub-sections wherever a section covers several items, then a section titled \"The Coaching Perspective\" in Haris Falas's first-person voice, then a \"Conclusion\" that ends with one clear takeaway sentence in <strong>.",
  "- The Coaching Perspective explains how the subject is chosen and applied for a real person: goals, training history, physical capacity, exercise proficiency, equipment, schedule and recovery capacity. A simple, well designed plan with measurable progression beats a complicated one without structure.",
  "- Be evidence-based and balanced: say what the evidence shows and its limits (sample size, who was studied). Never claim that more volume, more fatigue or more complexity is automatically better. Where relevant, separate short-term sensations (pump, burn, soreness) from long-term adaptation.",
  "- Tables are optional, never a default. Include an HTML <table> only when the article's central question genuinely compares alternatives side by side and a table makes that comparison clearer. For explanations, exercise guides, personal reflections and practical advice, use paragraphs or lists instead. Do not invent comparisons or add a summary table just to fill a template. A useful table has a <thead> header row and a <tbody>.",
  "- Position SmartyGym as valuing evidence-based training, professional coaching, intelligent programme design and long-term progression. No advertising language and no calls to subscribe.",
].join("\n");

/** The sources block: only verified publications may be cited, or none at all. */
export function sourcesInstruction(sources: ArticleSource[]): string {
  if (!sources.length) {
    return "SCIENTIFIC SOURCES: no verified publication is available for this article. Write from established training principles, name no study, give no statistics from studies, include no external links and no References section.";
  }
  return [
    "SCIENTIFIC SOURCES: cite ONLY the verified publications below, and only where they are relevant.",
    "- After each claim taken from a source add a clickable citation exactly like <a href=\"URL\" target=\"_blank\" rel=\"noopener noreferrer\">[n]</a>, using that source's number and URL.",
    "- State only what the abstract supports. Never invent numbers, and never cite, link or name any other study.",
    "- End the article with <h2>References</h2> and an <ol> listing every source you cited, numbered to match: authors, the title linked to its URL, journal and year.",
    "",
    ...sources.map((s) => `[${s.n}] ${s.authors}. ${s.title} ${s.journal}. ${s.year}. URL: ${s.url}\nAbstract: ${s.abstract}`),
  ].join("\n");
}

const normalise = (url: string) => url.trim().replace(/\/+$/, "").toLowerCase();

/**
 * Keeps an external link only when it points to a verified source (or to
 * SmartyGym itself). Anything else is unlinked, and a bare citation marker to
 * an unverified address is removed, so no invented reference is ever published.
 */
export function keepVerifiedExternalLinks(content: string, allowedUrls: string[]): string {
  const allowed = new Set(allowedUrls.map(normalise));
  return content.replace(/<a\s+([^>]*?)>([\s\S]*?)<\/a>/gi, (full, attrs: string, inner: string) => {
    const href = /href=["']([^"']*)["']/i.exec(attrs)?.[1] ?? "";
    if (!/^https?:/i.test(href)) return full;
    if (/^https?:\/\/(www\.)?smartygym\.com(\/|$)/i.test(href)) return full;
    if (allowed.has(normalise(href))) return full;
    return /^\s*\[\d+\]\s*$/.test(inner) ? "" : inner;
  });
}

/** Linked publications in an article, for its structured data. */
export function articleCitations(content: string): { name: string; url: string }[] {
  const seen = new Set<string>();
  const out: { name: string; url: string }[] = [];
  for (const m of content.matchAll(/<a\s+([^>]*?)>([\s\S]*?)<\/a>/gi)) {
    const href = /href=["']([^"']*)["']/i.exec(m[1] ?? "")?.[1] ?? "";
    const name = (m[2] ?? "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
    if (!/^https?:/i.test(href) || /smartygym\.com/i.test(href)) continue;
    if (name.length < 20 || seen.has(normalise(href))) continue;
    seen.add(normalise(href));
    out.push({ name: name.slice(0, 300), url: href });
  }
  return out.slice(0, 30);
}

/**
 * What an article still lacks against the standard. Empty means it complies.
 * Used to decide which articles need an upgrade and to refuse a weak rewrite.
 */
export function standardGaps(content: string, opts: { hasSources: boolean }): string[] {
  const gaps: string[] = [];
  const h2 = [...content.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => (m[1] ?? "").replace(/<[^>]*>/g, "").trim());
  if (/<h1[\s>]/i.test(content)) gaps.push("contains an <h1>");
  if (h2.length < 4) gaps.push("fewer than 4 <h2> sections");
  if (!/<h3[\s>]/i.test(content)) gaps.push("no <h3> sub-sections");
  if (!h2.some((h) => /coaching perspective/i.test(h))) gaps.push("no Coaching Perspective section");
  if (!h2.some((h) => /conclusion/i.test(h))) gaps.push("no Conclusion section");
  if (opts.hasSources) {
    if (!h2.some((h) => /^references$/i.test(h))) gaps.push("no References section");
    if (!/<a\s[^>]*>\s*\[\d+\]\s*<\/a>/i.test(content)) gaps.push("no clickable citations beside the claims");
  }
  return gaps;
}

/** Internal addresses an article links to, so an upgrade can prove it kept them. */
export function internalLinks(content: string): string[] {
  const out = new Set<string>();
  for (const m of content.matchAll(/<a\s+[^>]*?href=["']([^"']*)["']/gi)) {
    const href = (m[1] ?? "").trim();
    if (href.startsWith("/")) out.add(href.replace(/\/+$/, "") || "/");
    else if (/^https?:\/\/(www\.)?smartygym\.com/i.test(href)) out.add(href.replace(/^https?:\/\/(www\.)?smartygym\.com/i, "").replace(/\/+$/, "") || "/");
  }
  return [...out];
}

export const wordCount = (html: string) => html.replace(/<[^>]*>/g, " ").split(/\s+/).filter(Boolean).length;

/** Instructions for bringing an existing article up to the standard without replacing it. */
export const UPGRADE_RULES = [
  "THIS IS AN UPGRADE OF A PUBLISHED ARTICLE, NOT A NEW ARTICLE:",
  "- Keep the subject, the position it takes, its correct facts and its existing section topics. Keep the wording of existing <h2> headings that are good search phrases, and keep the opening answer if it is already direct.",
  "- Keep every existing internal link (an href starting with / or https://smartygym.com) exactly as it is, in a sentence where it fits.",
  "- Expand thin sections, add <h3> sub-sections, add the Coaching Perspective and the Conclusion. Tables are optional: only retain or add one when the article's central question is a genuine side-by-side comparison and the table helps the reader. Never add a table to an explanatory guide or invent a comparison.",
  "- Remove any statistic, study name or numeric claim that the verified sources below do not support. Established training principles may stay without a citation, worded as principles.",
  "- The first paragraph answers the reader's question directly in two or three sentences and contains the primary keyword.",
  "- Length: 1400 to 2000 words. HTML only: <h2>, <h3>, <p>, <ul>, <ol>, <li>, <strong>, <table>, <thead>, <tbody>, <tr>, <th>, <td>, <a>. No <h1>. Never use em dashes or en dashes.",
  "- Where injury, pain, surgery or rehabilitation is involved, tell readers to follow their doctor's or physiotherapist's clearance.",
].join("\n");
