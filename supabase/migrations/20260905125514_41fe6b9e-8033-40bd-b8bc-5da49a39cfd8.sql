ALTER TABLE public.site_banners REPLICA IDENTITY FULL;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'site_banners'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.site_banners;
  END IF;
END $$;