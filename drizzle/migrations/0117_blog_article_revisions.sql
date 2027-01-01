CREATE TABLE public.blog_article_revisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id uuid NOT NULL REFERENCES public.blog_articles(id) ON DELETE CASCADE,
  reason text NOT NULL DEFAULT 'standard-upgrade',
  title text NOT NULL,
  excerpt text,
  content text NOT NULL,
  sources_used integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX blog_article_revisions_article_idx ON public.blog_article_revisions (article_id, created_at DESC);
REVOKE ALL ON public.blog_article_revisions FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.blog_article_revisions TO service_role;
ALTER TABLE public.blog_article_revisions ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.blog_article_revisions IS 'Service-only safety copies of blog articles taken before an article-standard upgrade';