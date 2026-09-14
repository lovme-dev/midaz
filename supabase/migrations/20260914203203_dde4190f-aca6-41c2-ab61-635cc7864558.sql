DROP POLICY IF EXISTS "Orders insertable by all" ON public.orders;

DROP POLICY IF EXISTS "Users can create orders" ON public.pubg_account_orders;
CREATE POLICY "Users can create their own account orders" ON public.pubg_account_orders FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated users can upload site assets" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update site assets" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete site assets" ON storage.objects;