/**
 * Finds real, peer-reviewed publications for an article on PubMed, so the
 * writer can only cite sources that exist and whose abstract it was given.
 * Never throws: with no result the article is written without citations.
 */
import type { ArticleSource } from "@/lib/blog/article-standard";

const EUTILS = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils";
const REVIEW_FILTER = "(systematic review[pt] OR meta-analysis[pt] OR review[pt])";
const MAX_SOURCES = 8;
const TIMEOUT_MS = 12_000;

async function get(url: string): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { signal: controller.signal, headers: { "User-Agent": "SmartyGym/1.0 (https://smartygym.com)" } });
  } finally {
    clearTimeout(timer);
  }
}

const decode = (s: string) =>
  s.replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#x?[0-9a-f]+;/gi, " ").replace(/\s+/g, " ").trim();

/** Abstract text per PubMed id, read from the efetch XML. */
export function parseAbstracts(xml: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const block of xml.split(/<PubmedArticle[ >]/).slice(1)) {
    const id = /<PMID[^>]*>(\d+)<\/PMID>/.exec(block)?.[1];
    const parts = [...block.matchAll(/<AbstractText[^>]*>([\s\S]*?)<\/AbstractText>/g)].map((m) => decode(m[1] ?? ""));
    if (id && parts.length) out[id] = parts.join(" ").slice(0, 1800);
  }
  return out;
}

/** Plain search terms from free text, used when no better queries are given. */
export function fallbackQuery(topic: string): string {
  const stop = new Set(["the", "and", "for", "with", "that", "from", "what", "does", "how", "why", "your", "you", "about", "into", "than", "when", "this", "are", "not", "beyond", "properly", "done", "actually", "explained"]);
  return topic.toLowerCase().replace(/[^a-z0-9\s-]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !stop.has(w)).slice(0, 5).join(" ");
}

async function searchIds(query: string, max: number): Promise<string[]> {
  const term = encodeURIComponent(`(${query}) AND ${REVIEW_FILTER}`);
  const res = await get(`${EUTILS}/esearch.fcgi?db=pubmed&retmode=json&sort=relevance&retmax=${max}&datetype=pdat&reldate=5475&term=${term}`);
  if (!res.ok) return [];
  const json = (await res.json()) as { esearchresult?: { idlist?: string[] } };
  return json.esearchresult?.idlist ?? [];
}

export async function findArticleSources(queries: string[]): Promise<ArticleSource[]> {
  try {
    const clean = [...new Set(queries.map((q) => q.trim()).filter((q) => q.length > 3))].slice(0, 3);
    if (!clean.length) return [];
    const ids: string[] = [];
    for (const q of clean) {
      for (const id of await searchIds(q, 4)) if (!ids.includes(id)) ids.push(id);
    }
    const picked = ids.slice(0, MAX_SOURCES);
    if (!picked.length) return [];

    const [summaryRes, abstractRes] = await Promise.all([
      get(`${EUTILS}/esummary.fcgi?db=pubmed&retmode=json&id=${picked.join(",")}`),
      get(`${EUTILS}/efetch.fcgi?db=pubmed&rettype=abstract&retmode=xml&id=${picked.join(",")}`),
    ]);
    if (!summaryRes.ok || !abstractRes.ok) return [];
    const summary = (await summaryRes.json()) as {
      result?: Record<string, { title?: string; fulljournalname?: string; source?: string; pubdate?: string; authors?: { name?: string }[] }>;
    };
    const abstracts = parseAbstracts(await abstractRes.text());

    const sources: ArticleSource[] = [];
    for (const id of picked) {
      const row = summary.result?.[id];
      const abstract = abstracts[id];
      const title = decode(row?.title ?? "");
      // A source without a readable abstract cannot be checked, so it is not offered.
      if (!row || !title || !abstract) continue;
      const names = (row.authors ?? []).map((a) => a.name ?? "").filter(Boolean);
      sources.push({
        n: sources.length + 1,
        url: `https://pubmed.ncbi.nlm.nih.gov/${id}/`,
        title,
        authors: names.length > 3 ? `${names.slice(0, 3).join(", ")}, et al` : names.join(", ") || "Unknown authors",
        journal: row.fulljournalname || row.source || "",
        year: /\d{4}/.exec(row.pubdate ?? "")?.[0] ?? "",
        abstract,
      });
    }
    return sources;
  } catch (e) {
    console.error("[blog research] source lookup failed", e);
    return [];
  }
}

/** Turns an article subject into PubMed searches, then returns verified sources. */
export async function researchArticle(subject: string): Promise<ArticleSource[]> {
  let queries: string[] = [];
  try {
    const { generateSeoJson } = await import("@/lib/seo/ai.server");
    const out = await generateSeoJson<{ queries: string[] }>({
      instructions:
        "You prepare PubMed searches for a fitness and sports science article. Return 3 short search queries of 2 to 5 plain English keywords each, using the scientific terms researchers use (for example: resistance training volume hypertrophy). No operators, no quotes.",
      input: `Article subject: ${subject.slice(0, 1500)}`,
      schema: {
        name: "pubmed_queries",
        schema: { type: "object", additionalProperties: false, required: ["queries"], properties: { queries: { type: "array", items: { type: "string" } } } },
      },
    });
    queries = Array.isArray(out.queries) ? out.queries : [];
  } catch (e) {
    console.error("[blog research] query planning failed", e);
  }
  if (!queries.length) queries = [fallbackQuery(subject)];
  return findArticleSources(queries);
}
