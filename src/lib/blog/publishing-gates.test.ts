import { afterEach, describe, expect, it, vi } from "vitest";
import { verifyPubmedLinks } from "./research.server";
import { draftBlogArticle } from "../blog-admin.server";

vi.mock("./research.server", async (original) => ({
  ...await original<typeof import("./research.server")>(),
  researchArticle: vi.fn(async () => [{ n: 1, url: "https://pubmed.ncbi.nlm.nih.gov/37414459/", title: "Resistance training prescription", authors: "Currier BS", journal: "BJSM", year: "2023", abstract: "Resistance training improves strength." }]),
}));
vi.mock("@lovable.dev/ai-gateway", () => ({
  generateResponse: vi.fn(async () => ({ output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify({ title: "Training", content: "<p>A weak draft.</p>" }) }] }] })),
  PaymentRequiredError: class extends Error {}, RateLimitError: class extends Error {},
}));
afterEach(() => vi.unstubAllGlobals());
describe("blog publishing safeguards", () => {
  it("refuses an AI draft that still misses the standard after its last attempt", async () => {
    await expect(draftBlogArticle({ about: "Strength training" })).rejects.toThrow("did not meet the article standard");
  });
  it("rejects a nonexistent manual PubMed reference instead of publishing it", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}")));
    await expect(verifyPubmedLinks('<a href="https://pubmed.ncbi.nlm.nih.gov/99999999/">[1]</a>')).rejects.toThrow("could not be verified");
  });
  it("does not require research or a lookup for a personal article with no PubMed links", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    await expect(verifyPubmedLinks("<p>My coaching experience helps me choose a simple plan for each person.</p>")).resolves.toBeUndefined();
    expect(fetch).not.toHaveBeenCalled();
  });
  it("accepts a manual reference only with readable publication details and an abstract", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => new Response(url.includes("esummary")
      ? JSON.stringify({ result: { "37414459": { title: "Resistance training prescription", authors: [{ name: "Currier BS" }], pubdate: "2023", fulljournalname: "British Journal of Sports Medicine" } } })
      : '<PubmedArticle><PMID>37414459</PMID><AbstractText>Resistance training improved strength.</AbstractText></PubmedArticle>')));
    await expect(verifyPubmedLinks('<a href="https://pubmed.ncbi.nlm.nih.gov/37414459/">[1]</a>')).resolves.toBeUndefined();
  });
});
