-- admin_actions: admin-only
DROP POLICY IF EXISTS "Admin actions viewable by admins" ON public.admin_actions;
DROP POLICY IF EXISTS "Admin actions insertable by admins" ON public.admin_actions;
CREATE POLICY "Admin actions viewable by admins only" ON public.admin_actions FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin actions insertable by admins only" ON public.admin_actions FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- admin_notification_history
DROP POLICY IF EXISTS "Admin notification history insertable" ON public.admin_notification_history;

-- analytics
DROP POLICY IF EXISTS "Analytics viewable by all" ON public.analytics;
DROP POLICY IF EXISTS "Analytics updatable by all" ON public.analytics;

-- live_users
DROP POLICY IF EXISTS "Live users viewable by all" ON public.live_users;
DROP POLICY IF EXISTS "Live users manageable by all" ON public.live_users;
DROP POLICY IF EXISTS "Anyone can update their own session" ON public.live_users;
DROP POLICY IF EXISTS "Live users updatable by session" ON public.live_users;

-- orders
DROP POLICY IF EXISTS "Orders updatable by admins" ON public.orders;

-- page_views
DROP POLICY IF EXISTS "Page views viewable by admins" ON public.page_views;

-- pubg_account_credentials
DROP POLICY IF EXISTS "PUBG credentials viewable by admins" ON public.pubg_account_credentials;

-- user_roles
DROP POLICY IF EXISTS "User roles viewable by all" ON public.user_roles;
DROP POLICY IF EXISTS "User roles manageable by admins" ON public.user_roles;

-- storage: private pubg-accounts bucket
DROP POLICY IF EXISTS "PUBG account files are publicly accessible" ON storage.objects;
DROP POLICY IF EXISTS "Public can view PUBG account media" ON storage.objects;
DROP POLICY IF EXISTS "Public read pubg-accounts" ON storage.objects;
DROP POLICY IF EXISTS "Admins can view PUBG account files" ON storage.objects;
CREATE POLICY "Admins can view PUBG account files" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'pubg-accounts' AND public.has_role(auth.uid(), 'admin'::app_role));