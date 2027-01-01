ALTER TABLE public.blog_articles ADD COLUMN IF NOT EXISTS origin text NOT NULL DEFAULT 'admin';
UPDATE public.blog_articles SET origin = 'weekly' WHERE author_id IS NULL;
ALTER TABLE public.blog_articles ADD CONSTRAINT blog_articles_origin_check CHECK (origin IN ('weekly', 'commissioned', 'admin'));
COMMENT ON COLUMN public.blog_articles.origin IS 'Who created the article: weekly = scheduled job, commissioned = on-demand run from Cron jobs, admin = Admin Blog editor';