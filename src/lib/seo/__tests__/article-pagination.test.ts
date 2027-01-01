import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { articleHash, readPendingArticles } from "../article-optimizer.server";

describe("article search optimisation as the library grows", () => {
  it("finds changed articles beyond 400 and continues after a provider-shortened page", async () => {
    const rows = Array.from({ length: 453 }, (_, i) => {
      const row = { id: String(i), slug: `article-${i}`, title: `Article ${i}`, excerpt: "", content: "<p>Content</p>", category: "Training", seo_content_hash: "" };
      row.seo_content_hash = i < 450 ? articleHash(row) : "old";
      return row;
    });
    const offsets: number[] = [];
    const query = {
      select: () => query, eq: () => query, order: () => query,
      range: async (from: number, to: number) => {
        offsets.push(from);
        return { data: rows.slice(from, Math.min(to + 1, from + 17)), error: null };
      },
    };
    const db = { from: () => query } as unknown as SupabaseClient;
    const result = await readPendingArticles(db, 2);
    expect(result.pendingCount).toBe(3);
    expect(result.batch.map((r) => r.slug)).toEqual(["article-450", "article-451"]);
    expect(offsets.at(-1)).toBe(453);
    expect(result.batch).toHaveLength(2);
  });
});
