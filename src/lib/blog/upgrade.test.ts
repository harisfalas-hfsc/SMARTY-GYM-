import { describe, expect, it } from "vitest";
import { internalLinks, standardGaps, type ArticleSource } from "./article-standard";
import { pubmedIdsIn } from "./research.server";
import { upgradeProblems } from "./upgrade.server";

const source: ArticleSource = { n: 1, url: "https://pubmed.ncbi.nlm.nih.gov/36334240/", title: "T", authors: "A", journal: "J", year: "2023", abstract: "X" };
const filler = `<p>${"training stimulus matters more than the method ".repeat(150)}</p>`;
const compliant = [
  '<p>Answer with a claim <a href="https://pubmed.ncbi.nlm.nih.gov/36334240/" target="_blank">[1]</a> and <a href="/training">training</a>.</p>',
  "<h2>What builds strength</h2><h3>Loading</h3>", filler,
  "<h2>What builds muscle</h2><p>Volume.</p><h2>The Coaching Perspective</h2><p>I choose by the person.</p>",
  "<h2>Conclusion</h2><p><strong>Understand the stimulus.</strong></p>",
  '<h2>References</h2><ol><li><a href="https://pubmed.ncbi.nlm.nih.gov/36334240/">A real publication title here</a></li></ol>',
].join("");

describe("article standard applied to existing articles", () => {
  it("accepts an article with sections, sub-sections, coaching perspective, conclusion and cited references", () => {
    expect(standardGaps(compliant, { hasSources: true })).toEqual([]);
  });

  it("names every missing part of an old style article", () => {
    const old = "<p>Intro.</p><h2>One</h2><p>Text.</p><h2>Two</h2><p>Text.</p>";
    expect(standardGaps(old, { hasSources: true })).toEqual([
      "fewer than 4 <h2> sections", "no <h3> sub-sections", "no Coaching Perspective section", "no Conclusion section",
      "no References section", "no clickable citations beside the claims",
    ]);
  });

  it("asks for no references when no verified publication exists", () => {
    const noRefs = compliant.replace(/<h2>References<\/h2>[\s\S]*$/, "").replace(/<a href="https:[^>]*>\[1\]<\/a>/, "");
    expect(standardGaps(noRefs, { hasSources: false })).toEqual([]);
    expect(standardGaps(noRefs, { hasSources: true })).toContain("no References section");
  });

  it("refuses a rewrite that drops an internal link, is shorter, or misses the standard", () => {
    const before = `<p><a href="/training">hub</a> <a href="https://smartygym.com/exercise-library/">library</a></p>${filler}`;
    expect(internalLinks(before)).toEqual(["/training", "/exercise-library"]);
    expect(upgradeProblems(before, compliant, [source])).toEqual(["dropped internal links: /exercise-library"]);
    expect(upgradeProblems(before, `${compliant}<p><a href="/exercise-library">library</a></p>`, [source])).toEqual([]);
    expect(upgradeProblems(`${before}${filler}`, `${compliant}<p><a href="/exercise-library">library</a></p>`, [source])).toContain("shorter than the current article");
    expect(upgradeProblems(before, "<p>Too short.</p>", [source]).length).toBeGreaterThan(3);
  });

  it("finds the PubMed publications an article already links to, once each", () => {
    expect(pubmedIdsIn('<a href="https://pubmed.ncbi.nlm.nih.gov/8897392/">a</a> <a href="http://pubmed.ncbi.nlm.nih.gov/8897392">b</a> <a href="https://pubmed.ncbi.nlm.nih.gov/33955140/">c</a>')).toEqual(["8897392", "33955140"]);
  });
});
