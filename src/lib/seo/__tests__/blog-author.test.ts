import { describe, expect, it } from "vitest";
import {
  articleTopic,
  authoredArticlesSchema,
  blogArticleAttribution,
  blogArticleDescription,
  blogArticleKeywords,
  blogArticleTitle,
  blogAuthorSchema,
} from "@/lib/seo/blog-author";

describe("blog articles are tied to Haris Falas and SmartyGym", () => {
  it("names the author and SmartyGym in every article title", () => {
    expect(
      blogArticleTitle({ title: "Zero to Strict Push-Up", seo_title: "First Strict Push-Up Progression | SmartyGym" }),
    ).toBe("First Strict Push-Up Progression | Haris Falas, SmartyGym");
    expect(blogArticleTitle({ title: "Why AI Fitness Apps Are Dangerous", seo_title: null })).toBe(
      "Why AI Fitness Apps Are Dangerous | Haris Falas, SmartyGym",
    );
  });

  it("never repeats the names when a title already carries them", () => {
    expect(articleTopic("Pull-Up Guide | SmartyGym Blog")).toBe("Pull-Up Guide");
    expect(blogArticleTitle({ title: "x", seo_title: "Pull-Up Guide | Haris Falas, SmartyGym" })).toBe(
      "Pull-Up Guide | Haris Falas, SmartyGym",
    );
  });

  it("names the author and SmartyGym in the description once", () => {
    const d = blogArticleDescription("Learn the push-up step by step");
    expect(d).toBe("Learn the push-up step by step. By Haris Falas, Sports Scientist (CSCS), for SmartyGym.");
    expect(blogArticleDescription(d)).toBe(d);
  });

  it("adds the author and brand to key phrases without duplicates", () => {
    expect(blogArticleKeywords(["push-up progression", "smartygym"])).toEqual([
      "push-up progression",
      "smartygym",
      "Haris Falas",
    ]);
  });

  it("points every spelling of the author at one profile entity", () => {
    for (const name of [null, "Haris Falas", "HARIS FALAS"]) {
      const author = blogAuthorSchema(name);
      expect(author["@id"]).toBe("https://smartygym.com/haris-falas#person");
      expect(author.name).toBe("Haris Falas");
    }
  });

  it("lists each article under the author profile and the AI guide", () => {
    const [item] = authoredArticlesSchema([{ slug: "pull-ups", title: "Pull-Ups", published_at: "2026-12-01T00:00:00Z" }]);
    expect(item?.url).toBe("https://smartygym.com/blog/pull-ups");
    expect(item?.author).toEqual({ "@id": "https://smartygym.com/haris-falas#person" });
    expect(blogArticleAttribution("HARIS FALAS")).toContain("Author: Haris Falas");
    expect(blogArticleAttribution(null)).toContain("Publisher: SmartyGym");
  });
});
