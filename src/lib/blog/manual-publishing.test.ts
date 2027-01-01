import { beforeEach, describe, expect, it, vi } from "vitest";

const { db, verify, optimize, indexNow } = vi.hoisted(() => ({
  db: { from: vi.fn() }, verify: vi.fn(), optimize: vi.fn(), indexNow: vi.fn(),
}));
vi.mock("@tanstack/react-start", () => ({ createServerFn: () => {
  const builder = { middleware: () => builder, inputValidator: () => builder, handler: (handler: unknown) => handler };
  return builder;
} }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: db }));
vi.mock("./research.server", () => ({ verifyPubmedLinks: verify }));
vi.mock("../seo/article-optimizer.server", () => ({ optimizeArticles: optimize }));
vi.mock("../seo/indexnow.server", () => ({ submitToIndexNow: indexNow }));
vi.mock("../cron/blog-generator.server", () => ({ validateAndFixLinks: (s: string) => s, estimateReadTime: () => "1 min", generateSlug: () => "personal-note" }));
import { adminSaveBlogArticle, adminSetBlogVisibility } from "../blog-admin.functions";

const id = "abbc60f4-a42a-4bcd-b290-3c633cdd5a27";
const content = "<p>This is my own coaching note, without a table, references or a fixed set of sections.</p>";
const input = { id, title: "My coaching note", excerpt: "Personal experience", content, category: "Training", image_url: null, image_alt: null, is_published: true };
const context = { userId: "admin" };
// Unit tests exercise the handler, not the RPC transport.
const save = adminSaveBlogArticle as unknown as (p: { data: typeof input; context: typeof context }) => Promise<unknown>;
const show = adminSetBlogVisibility as unknown as (p: { data: { ids: string[]; visible: boolean }; context: typeof context }) => Promise<unknown>;
let writes: unknown[];
beforeEach(() => {
  vi.clearAllMocks(); writes = []; verify.mockResolvedValue(undefined);
  db.from.mockImplementation((table: string) => {
    let cols = "";
    const q = {
      select: (c: string) => { cols = c; return q; }, eq: () => q, in: () => q, is: () => q,
      update: (value: unknown) => { writes.push(value); return q; },
      maybeSingle: async () => ({ data: table === "user_roles" ? { role: "admin" } : { slug: "personal-note", published_at: "2027-01-01" }, error: null }),
      then: (resolve: (v: unknown) => unknown) => Promise.resolve({ data: cols === "title,content" ? [{ title: input.title, content }] : [{ slug: "personal-note" }], error: null }).then(resolve),
    }; return q;
  });
});
describe("manual editorial freedom with SEO preserved", () => {
  it("saves a personal article without forced sections or research and retains SEO and IndexNow", async () => {
    await expect(save({ data: input, context })).resolves.toMatchObject({ ok: true });
    expect(writes).toContainEqual(expect.objectContaining({ content, is_published: true }));
    expect(verify).toHaveBeenCalledWith(content);
    expect(optimize).toHaveBeenCalledWith(db, { slug: "personal-note" });
    expect(indexNow).toHaveBeenCalledWith(["/blog/personal-note", "/blog"]);
  });
  it("shows a previously hidden personal article without forcing an upgrade", async () => {
    await expect(show({ data: { ids: [id], visible: true }, context })).resolves.toMatchObject({ ok: true });
    expect(verify).toHaveBeenCalledWith(content);
    expect(optimize).toHaveBeenCalledWith(db);
    expect(indexNow).toHaveBeenCalledWith(["/blog/personal-note", "/blog"]);
  });
  it("still prevents a nonexistent included research reference from being published", async () => {
    verify.mockRejectedValue(new Error("A PubMed reference could not be verified"));
    await expect(save({ data: input, context })).rejects.toThrow("could not be verified");
    expect(writes).toEqual([]);
    await expect(show({ data: { ids: [id], visible: true }, context })).rejects.toThrow("could not be verified");
    expect(writes).toEqual([]);
  });
});