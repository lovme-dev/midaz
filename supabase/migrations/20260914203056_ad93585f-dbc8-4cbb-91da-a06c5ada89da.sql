ALTER TABLE public.pubg_accounts DROP COLUMN IF EXISTS login_email;
ALTER TABLE public.pubg_accounts DROP COLUMN IF EXISTS login_password;
ALTER TABLE public.pubg_accounts DROP COLUMN IF EXISTS recovery_info;

DROP POLICY IF EXISTS "Public can read site assets" ON storage.objects;
CREATE POLICY "Public can read site assets" ON storage.objects FOR SELECT USING (bucket_id = 'site-assets');