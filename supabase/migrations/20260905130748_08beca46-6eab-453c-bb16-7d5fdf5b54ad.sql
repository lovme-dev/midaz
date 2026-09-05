-- Storage access rules
CREATE POLICY "Public can read site assets" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id IN ('site-assets','pubg-accounts'));
CREATE POLICY "Admins can upload site assets" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id IN ('site-assets','pubg-accounts') AND public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update site assets" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id IN ('site-assets','pubg-accounts') AND public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can delete site assets" ON storage.objects FOR DELETE TO authenticated USING (bucket_id IN ('site-assets','pubg-accounts') AND public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Users can upload own avatar" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'site-assets' AND (storage.foldername(name))[1] = 'avatars');
CREATE POLICY "Users can update own avatar" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'site-assets' AND (storage.foldername(name))[1] = 'avatars');

-- Cancelled -> refund_review after 5 seconds
CREATE OR REPLACE FUNCTION public.auto_update_cancelled_to_refund_review()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
UPDATE public.orders
SET status = 'refund_review', updated_at = NOW()
WHERE status = 'cancelled'
AND updated_at < NOW() - INTERVAL '5 seconds';
END;
$function$;