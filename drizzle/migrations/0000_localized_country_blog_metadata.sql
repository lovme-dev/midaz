ALTER TABLE public.blogs ADD COLUMN IF NOT EXISTS country_code text, ADD COLUMN IF NOT EXISTS language text DEFAULT 'en', ADD COLUMN IF NOT EXISTS word_count integer, ADD COLUMN IF NOT EXISTS editorial_status text DEFAULT 'draft', ADD COLUMN IF NOT EXISTS sources jsonb DEFAULT '[]'::jsonb;
CREATE INDEX IF NOT EXISTS blogs_country_published_idx ON public.blogs(country_code,published);
DROP POLICY IF EXISTS "Blogs viewable by all" ON public.blogs;
GRANT SELECT ON public.blogs TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.blogs TO authenticated;
GRANT ALL ON public.blogs TO service_role;
ALTER TABLE public.blogs ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.validate_country_blog_publish() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN IF NEW.country_code IS NOT NULL AND NEW.published THEN IF NEW.editorial_status <> 'reviewed' OR COALESCE(NEW.word_count,0) <= 1000 OR COALESCE(NEW.language,'') = '' OR COALESCE(NEW.meta_title,'') = '' OR COALESCE(NEW.meta_description,'') = '' THEN RAISE EXCEPTION 'Country articles require reviewed status, more than 1000 words, language and SEO metadata'; END IF; END IF; RETURN NEW; END; $$;
CREATE TRIGGER validate_country_blog_publish_trigger BEFORE INSERT OR UPDATE ON public.blogs FOR EACH ROW EXECUTE FUNCTION public.validate_country_blog_publish();