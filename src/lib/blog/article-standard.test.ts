import { describe, expect, it } from "vitest";
import { ARTICLE_STANDARD, articleCitations, keepVerifiedExternalLinks, sourcesInstruction, type ArticleSource } from "./article-standard";
import { fallbackQuery, parseAbstracts } from "./research.server";

const source: ArticleSource = {
  n: 1, url: "https://pubmed.ncbi.nlm.nih.gov/36334240/", title: "Influence of Resistance Training Proximity-to-Failure on Skeletal Muscle Hypertrophy.",
  authors: "Refalo MC, Helms ER, Trexler ET, et al", journal: "Sports Medicine", year: "2023", abstract: "No advantage for momentary muscular failure.",
};

describe("article standard for every blog article", () => {
  it("publishes only links to verified sources and removes invented references", () => {
    const html = [
      '<p>Real <a href="https://pubmed.ncbi.nlm.nih.gov/36334240" target="_blank">[1]</a>.',
      'Invented <a href="https://pubmed.ncbi.nlm.nih.gov/99999999/">[2]</a>.',
      'Named <a href="https://example.org/study">A made up study</a>.',
      'Inside <a href="/training">training hub</a> and <a href="https://smartygym.com/blog">blog</a>.</p>',
    ].join(" ");
    const out = keepVerifiedExternalLinks(html, [source.url]);
    expect(out).toContain('href="https://pubmed.ncbi.nlm.nih.gov/36334240"');
    expect(out).not.toContain("99999999");
    expect(out).not.toContain("[2]");
    expect(out).toContain("A made up study");
    expect(out).not.toContain("example.org");
    expect(out).toContain('href="/training"');
    expect(out).toContain('href="https://smartygym.com/blog"');
  });

  it("with no verified source the writer is told to cite nothing", () => {
    expect(sourcesInstruction([])).toMatch(/name no study/);
    expect(sourcesInstruction([])).toMatch(/no References section/);
    const withSource = sourcesInstruction([source]);
    expect(withSource).toContain(source.url);
    expect(withSource).toContain("<h2>References</h2>");
    expect(withSource).toMatch(/never cite, link or name any other study/);
  });

  it("keeps the search and coaching approach without forcing tables into every topic", () => {
    for (const part of ["primary keyword", "<h3>", "The Coaching Perspective", "<table>", "No advertising"]) expect(ARTICLE_STANDARD).toContain(part);
    expect(ARTICLE_STANDARD + sourcesInstruction([source])).not.toMatch(/[—–]/);
    expect(ARTICLE_STANDARD).toContain("Tables are optional, never a default");
    expect(ARTICLE_STANDARD).toContain("central question genuinely compares alternatives");
    expect(ARTICLE_STANDARD).toContain("Do not invent comparisons");
  });

  it("lists linked publications once each for search engines, not citation markers or own pages", () => {
    const html = `<a href="${source.url}">[1]</a> <ol><li><a href="${source.url}">${source.title}</a></li></ol> <a href="https://smartygym.com/training">The SmartyGym training hub page</a>`;
    expect(articleCitations(html)).toEqual([{ name: source.title, url: source.url }]);
  });

  it("reads abstracts per publication and builds a plain fallback search", () => {
    const xml = '<PubmedArticle><MedlineCitation><PMID Version="1">111</PMID><Abstract><AbstractText Label="RESULTS">Strength <i>improved</i> &amp; grew.</AbstractText><AbstractText>Done.</AbstractText></Abstract></MedlineCitation></PubmedArticle><PubmedArticle><PMID>222</PMID></PubmedArticle>';
    expect(parseAbstracts(xml)).toEqual({ "111": "Strength improved & grew. Done." });
    expect(fallbackQuery("Deload weeks: when and how")).toBe("deload weeks");
  });
});
