CREATE TABLE IF NOT EXISTS public.profiles (
id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
email TEXT,
full_name TEXT,
avatar_url TEXT,
created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
PRIMARY KEY (id)
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS provider text DEFAULT 'email',
ADD COLUMN IF NOT EXISTS facebook_id text,
ADD COLUMN IF NOT EXISTS avatar_imported boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS email_verified boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS last_sign_in timestamp with time zone DEFAULT now(),
ADD COLUMN IF NOT EXISTS auth_attempts integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS locked_until timestamp with time zone;
CREATE INDEX IF NOT EXISTS idx_profiles_facebook_id ON public.profiles(facebook_id);
CREATE INDEX IF NOT EXISTS idx_profiles_email_verified ON public.profiles(email_verified);
CREATE OR REPLACE FUNCTION public.reset_auth_attempts(user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
UPDATE public.profiles
SET
auth_attempts = 0,
locked_until = NULL,
last_sign_in = now()
WHERE id = user_id;
END;
$$;
CREATE TABLE IF NOT EXISTS public.profiles (
id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
email TEXT,
full_name TEXT,
avatar_url TEXT,
provider TEXT,
facebook_id TEXT,
email_verified BOOLEAN DEFAULT false,
avatar_imported BOOLEAN DEFAULT false,
auth_attempts INTEGER DEFAULT 0,
locked_until TIMESTAMP WITH TIME ZONE,
last_sign_in TIMESTAMP WITH TIME ZONE,
created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS provider TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS facebook_id TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email_verified BOOLEAN DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_imported BOOLEAN DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS auth_attempts INTEGER DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS locked_until TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_sign_in TIMESTAMP WITH TIME ZONE;
CREATE OR REPLACE FUNCTION public.check_auth_rate_limit(user_email TEXT)
RETURNS BOOLEAN AS $$
DECLARE
profile_record public.profiles%ROWTYPE;
BEGIN
SELECT * INTO profile_record FROM public.profiles WHERE email = user_email;
IF NOT FOUND THEN
RETURN TRUE;
END IF;
IF profile_record.locked_until IS NOT NULL AND profile_record.locked_until > NOW() THEN
RETURN FALSE;
END IF;
IF profile_record.auth_attempts >= 5 THEN
UPDATE public.profiles
SET locked_until = NOW() + INTERVAL '15 minutes'
WHERE email = user_email;
RETURN FALSE;
END IF;
RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';
CREATE OR REPLACE FUNCTION public.increment_auth_attempts(user_email TEXT)
RETURNS VOID AS $$
BEGIN
UPDATE public.profiles
SET auth_attempts = COALESCE(auth_attempts, 0) + 1,
updated_at = NOW()
WHERE email = user_email;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';
CREATE OR REPLACE FUNCTION public.reset_auth_attempts(user_id TEXT)
RETURNS VOID AS $$
BEGIN
UPDATE public.profiles
SET auth_attempts = 0,
locked_until = NULL,
last_sign_in = NOW(),
updated_at = NOW()
WHERE id::text = user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';
CREATE TABLE IF NOT EXISTS public.game_profiles (
id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
game TEXT NOT NULL,
player_id TEXT NOT NULL,
username TEXT,
server TEXT,
region TEXT,
created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.game_profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view their own game profiles" ON public.game_profiles;
CREATE POLICY "Users can view their own game profiles" ON public.game_profiles
FOR SELECT
USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can create their own game profiles" ON public.game_profiles;
CREATE POLICY "Users can create their own game profiles" ON public.game_profiles
FOR INSERT
WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update their own game profiles" ON public.game_profiles;
CREATE POLICY "Users can update their own game profiles" ON public.game_profiles
FOR UPDATE
USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can delete their own game profiles" ON public.game_profiles;
CREATE POLICY "Users can delete their own game profiles" ON public.game_profiles
FOR DELETE
USING (auth.uid() = user_id);
DROP TRIGGER IF EXISTS update_game_profiles_updated_at ON public.game_profiles;
CREATE TRIGGER update_game_profiles_updated_at BEFORE UPDATE ON public.game_profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
DO $$ BEGIN
IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'app_role') THEN
CREATE TYPE public.app_role AS ENUM ('admin', 'user');
END IF;
END $$;
CREATE TABLE IF NOT EXISTS public.user_roles (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
user_id UUID NOT NULL,
role public.app_role NOT NULL,
created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
UNIQUE (user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
IF NOT EXISTS (
SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_roles' AND policyname = 'Users can read their own roles'
) THEN
DROP POLICY IF EXISTS "Users can read their own roles" ON public.user_roles;
CREATE POLICY "Users can read their own roles" ON public.user_roles
FOR SELECT
USING (auth.uid() = user_id);
END IF;
END $$;
DO $$ BEGIN
IF NOT EXISTS (
SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_roles' AND policyname = 'Only admins can insert roles'
) THEN
DROP POLICY IF EXISTS "Only admins can insert roles" ON public.user_roles;
CREATE POLICY "Only admins can insert roles" ON public.user_roles
FOR INSERT
WITH CHECK (public.has_role(auth.uid(), 'admin'));
END IF;
IF NOT EXISTS (
SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_roles' AND policyname = 'Only admins can update roles'
) THEN
DROP POLICY IF EXISTS "Only admins can update roles" ON public.user_roles;
CREATE POLICY "Only admins can update roles" ON public.user_roles
FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'));
END IF;
IF NOT EXISTS (
SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_roles' AND policyname = 'Only admins can delete roles'
) THEN
DROP POLICY IF EXISTS "Only admins can delete roles" ON public.user_roles;
CREATE POLICY "Only admins can delete roles" ON public.user_roles
FOR DELETE
USING (public.has_role(auth.uid(), 'admin'));
END IF;
END $$;
CREATE TABLE IF NOT EXISTS public.uc_packages (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
name TEXT NOT NULL,
amount INTEGER NOT NULL,
price NUMERIC(10,2) NOT NULL,
active BOOLEAN NOT NULL DEFAULT TRUE,
created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.uc_packages ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
IF NOT EXISTS (
SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'uc_packages' AND policyname = 'UC packages are publicly readable'
) THEN
DROP POLICY IF EXISTS "UC packages are publicly readable" ON public.uc_packages;
CREATE POLICY "UC packages are publicly readable" ON public.uc_packages FOR SELECT USING (true);
END IF;
IF NOT EXISTS (
SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'uc_packages' AND policyname = 'Only admins can insert uc packages'
) THEN
DROP POLICY IF EXISTS "Only admins can insert uc packages" ON public.uc_packages;
CREATE POLICY "Only admins can insert uc packages" ON public.uc_packages FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'));
END IF;
IF NOT EXISTS (
SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'uc_packages' AND policyname = 'Only admins can update uc packages'
) THEN
DROP POLICY IF EXISTS "Only admins can update uc packages" ON public.uc_packages;
CREATE POLICY "Only admins can update uc packages" ON public.uc_packages FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));
END IF;
IF NOT EXISTS (
SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'uc_packages' AND policyname = 'Only admins can delete uc packages'
) THEN
DROP POLICY IF EXISTS "Only admins can delete uc packages" ON public.uc_packages;
CREATE POLICY "Only admins can delete uc packages" ON public.uc_packages FOR DELETE USING (public.has_role(auth.uid(), 'admin'));
END IF;
END $$;
DROP TRIGGER IF EXISTS update_uc_packages_updated_at ON public.uc_packages;
CREATE TRIGGER update_uc_packages_updated_at BEFORE UPDATE ON public.uc_packages
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX IF NOT EXISTS idx_uc_packages_active ON public.uc_packages(active);
CREATE TABLE IF NOT EXISTS public.site_assets (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
asset_key TEXT UNIQUE NOT NULL,
url TEXT NOT NULL,
updated_by UUID,
created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.site_assets ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
IF NOT EXISTS (
SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'site_assets' AND policyname = 'Site assets are publicly readable'
) THEN
DROP POLICY IF EXISTS "Site assets are publicly readable" ON public.site_assets;
CREATE POLICY "Site assets are publicly readable" ON public.site_assets FOR SELECT USING (true);
END IF;
IF NOT EXISTS (
SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'site_assets' AND policyname = 'Only admins can modify site assets'
) THEN
DROP POLICY IF EXISTS "Only admins can modify site assets" ON public.site_assets;
CREATE POLICY "Only admins can modify site assets" ON public.site_assets FOR ALL
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));
END IF;
END $$;
DROP TRIGGER IF EXISTS update_site_assets_updated_at ON public.site_assets;
CREATE TRIGGER update_site_assets_updated_at BEFORE UPDATE ON public.site_assets
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TABLE IF NOT EXISTS public.payment_credentials (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
method TEXT NOT NULL,
name TEXT NOT NULL,
value TEXT NOT NULL,
created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.payment_credentials ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
IF NOT EXISTS (
SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'payment_credentials' AND policyname = 'Only admins can read payment credentials'
) THEN
DROP POLICY IF EXISTS "Only admins can read payment credentials" ON public.payment_credentials;
CREATE POLICY "Only admins can read payment credentials" ON public.payment_credentials FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));
END IF;
IF NOT EXISTS (
SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'payment_credentials' AND policyname = 'Only admins can modify payment credentials'
) THEN
DROP POLICY IF EXISTS "Only admins can modify payment credentials" ON public.payment_credentials;
CREATE POLICY "Only admins can modify payment credentials" ON public.payment_credentials FOR ALL
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));
END IF;
END $$;
DROP TRIGGER IF EXISTS update_payment_credentials_updated_at ON public.payment_credentials;
CREATE TRIGGER update_payment_credentials_updated_at BEFORE UPDATE ON public.payment_credentials
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TABLE IF NOT EXISTS public.content_blocks (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
content_key TEXT UNIQUE NOT NULL,
title TEXT,
content TEXT,
created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.content_blocks ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
IF NOT EXISTS (
SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'content_blocks' AND policyname = 'Content blocks public read'
) THEN
DROP POLICY IF EXISTS "Content blocks public read" ON public.content_blocks;
CREATE POLICY "Content blocks public read" ON public.content_blocks FOR SELECT USING (true);
END IF;
IF NOT EXISTS (
SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'content_blocks' AND policyname = 'Only admins can modify content blocks'
) THEN
DROP POLICY IF EXISTS "Only admins can modify content blocks" ON public.content_blocks;
CREATE POLICY "Only admins can modify content blocks" ON public.content_blocks FOR ALL
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));
END IF;
END $$;
DROP TRIGGER IF EXISTS update_content_blocks_updated_at ON public.content_blocks;
CREATE TRIGGER update_content_blocks_updated_at BEFORE UPDATE ON public.content_blocks
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DO $$ BEGIN
IF NOT EXISTS (
SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public read for assets bucket'
) THEN
DROP POLICY IF EXISTS "Public read for assets bucket" ON storage.objects;
CREATE POLICY "Public read for assets bucket" ON storage.objects FOR SELECT
USING (bucket_id = 'assets');
END IF;
IF NOT EXISTS (
SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Admins can manage assets bucket'
) THEN
DROP POLICY IF EXISTS "Admins can manage assets bucket" ON storage.objects;
CREATE POLICY "Admins can manage assets bucket" ON storage.objects FOR ALL
USING (bucket_id = 'assets' AND public.has_role(auth.uid(), 'admin'))
WITH CHECK (bucket_id = 'assets' AND public.has_role(auth.uid(), 'admin'));
END IF;
END $$;
CREATE OR REPLACE FUNCTION public.list_users_with_admin()
RETURNS TABLE(user_id uuid, email text, is_admin boolean)
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $function$
SELECT p.id AS user_id,
p.email,
EXISTS (
SELECT 1 FROM public.user_roles ur
WHERE ur.user_id = p.id AND ur.role = 'admin'
) AS is_admin
FROM public.profiles p
ORDER BY p.created_at DESC;
$function$;
CREATE TABLE IF NOT EXISTS public.orders (
id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
user_id uuid NOT NULL,
package_id uuid REFERENCES public.uc_packages(id),
amount integer NOT NULL,
price numeric NOT NULL,
status text NOT NULL DEFAULT 'pending',
payment_method text,
transaction_id text,
player_id text,
server_name text,
created_at timestamp with time zone NOT NULL DEFAULT now(),
updated_at timestamp with time zone NOT NULL DEFAULT now()
);
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view their own orders" ON public.orders;
CREATE POLICY "Users can view their own orders" ON public.orders
FOR SELECT
USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can create their own orders" ON public.orders;
CREATE POLICY "Users can create their own orders" ON public.orders
FOR INSERT
WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Admins can view all orders" ON public.orders;
CREATE POLICY "Admins can view all orders" ON public.orders
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Admins can modify all orders" ON public.orders;
CREATE POLICY "Admins can modify all orders" ON public.orders
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS status text DEFAULT 'active',
ADD COLUMN IF NOT EXISTS blocked_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS total_orders integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_spent numeric DEFAULT 0;
CREATE TABLE IF NOT EXISTS public.admin_logs (
id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
admin_id uuid NOT NULL,
action text NOT NULL,
target_type text,
target_id text,
details jsonb,
created_at timestamp with time zone NOT NULL DEFAULT now()
);
ALTER TABLE public.admin_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Only admins can view admin logs" ON public.admin_logs;
CREATE POLICY "Only admins can view admin logs" ON public.admin_logs
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Only admins can create admin logs" ON public.admin_logs;
CREATE POLICY "Only admins can create admin logs" ON public.admin_logs
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
DROP TRIGGER IF EXISTS update_orders_updated_at ON public.orders;
CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
CREATE OR REPLACE FUNCTION public.log_admin_action(
p_action text,
p_target_type text DEFAULT NULL,
p_target_id text DEFAULT NULL,
p_details jsonb DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
INSERT INTO public.admin_logs (admin_id, action, target_type, target_id, details)
VALUES (auth.uid(), p_action, p_target_type, p_target_id, p_details);
END;
$function$;
CREATE TABLE IF NOT EXISTS public.page_views (
id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
path TEXT NOT NULL,
user_agent TEXT,
ip_address TEXT,
referrer TEXT,
user_id UUID DEFAULT NULL,
session_id TEXT,
created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_page_views_path ON public.page_views(path);
CREATE INDEX IF NOT EXISTS idx_page_views_created_at ON public.page_views(created_at);
CREATE INDEX IF NOT EXISTS idx_page_views_user_id ON public.page_views(user_id);
CREATE INDEX IF NOT EXISTS idx_page_views_session_id ON public.page_views(session_id);
CREATE TABLE IF NOT EXISTS public.live_users (
id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
session_id TEXT NOT NULL UNIQUE,
user_id UUID DEFAULT NULL,
path TEXT NOT NULL,
user_agent TEXT,
last_seen TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_live_users_session_id ON public.live_users(session_id);
CREATE INDEX IF NOT EXISTS idx_live_users_last_seen ON public.live_users(last_seen);
CREATE INDEX IF NOT EXISTS idx_live_users_user_id ON public.live_users(user_id);
ALTER TABLE public.page_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_users ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Only admins can view page views" ON public.page_views;
CREATE POLICY "Only admins can view page views" ON public.page_views
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Only admins can view live users" ON public.live_users;
CREATE POLICY "Only admins can view live users" ON public.live_users
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Anyone can update their own session" ON public.live_users;
CREATE POLICY "Anyone can update their own session" ON public.live_users
FOR UPDATE
USING (true);
CREATE OR REPLACE FUNCTION public.get_page_views_analytics(days_back INTEGER DEFAULT 7)
RETURNS TABLE(
total_views BIGINT,
unique_visitors BIGINT,
top_pages JSONB
)
LANGUAGE sql
STABLE SECURITY DEFINER
AS $$
WITH page_stats AS (
SELECT
COUNT(*) as total_views,
COUNT(DISTINCT COALESCE(user_id::text, session_id)) as unique_visitors
FROM public.page_views
WHERE created_at >= NOW() - (days_back || ' days')::INTERVAL
),
top_pages_data AS (
SELECT
path,
COUNT(*) as views
FROM public.page_views
WHERE created_at >= NOW() - (days_back || ' days')::INTERVAL
GROUP BY path
ORDER BY views DESC
LIMIT 10
)
SELECT
ps.total_views,
ps.unique_visitors,
(SELECT jsonb_agg(jsonb_build_object('path', path, 'views', views)) FROM top_pages_data) as top_pages
FROM page_stats ps;
$$;
CREATE OR REPLACE FUNCTION public.cleanup_live_users()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
AS $$
DELETE FROM public.live_users
WHERE last_seen < NOW() - INTERVAL '5 minutes';
$$;
CREATE TABLE IF NOT EXISTS public.pubg_accounts (
id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
title TEXT NOT NULL,
description TEXT,
price NUMERIC NOT NULL,
video_url TEXT,
thumbnail_url TEXT,
login_email TEXT,
login_password TEXT,
recovery_info TEXT,
status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'sold')),
video_duration INTEGER,
created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.pubg_accounts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can view available accounts" ON public.pubg_accounts;
CREATE POLICY "Public can view available accounts" ON public.pubg_accounts
FOR SELECT
USING (status = 'available');
DROP POLICY IF EXISTS "Admins can manage all accounts" ON public.pubg_accounts;
CREATE POLICY "Admins can manage all accounts" ON public.pubg_accounts
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
DROP TRIGGER IF EXISTS update_pubg_accounts_updated_at ON public.pubg_accounts;
CREATE TRIGGER update_pubg_accounts_updated_at BEFORE UPDATE ON public.pubg_accounts
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
DROP POLICY IF EXISTS "Public can view PUBG account media" ON storage.objects;
CREATE POLICY "Public can view PUBG account media" ON storage.objects
FOR SELECT
USING (bucket_id = 'pubg-accounts');
DROP POLICY IF EXISTS "Admins can upload PUBG account media" ON storage.objects;
CREATE POLICY "Admins can upload PUBG account media" ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'pubg-accounts' AND has_role(auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Admins can update PUBG account media" ON storage.objects;
CREATE POLICY "Admins can update PUBG account media" ON storage.objects
FOR UPDATE
USING (bucket_id = 'pubg-accounts' AND has_role(auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Admins can delete PUBG account media" ON storage.objects;
CREATE POLICY "Admins can delete PUBG account media" ON storage.objects
FOR DELETE
USING (bucket_id = 'pubg-accounts' AND has_role(auth.uid(), 'admin'::app_role));
CREATE INDEX IF NOT EXISTS idx_pubg_accounts_status ON public.pubg_accounts(status);
CREATE INDEX IF NOT EXISTS idx_pubg_accounts_price ON public.pubg_accounts(price);
CREATE INDEX IF NOT EXISTS idx_pubg_accounts_created_at ON public.pubg_accounts(created_at);
CREATE TABLE IF NOT EXISTS public.pubg_account_orders (
id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
user_id UUID,
account_id UUID REFERENCES public.pubg_accounts(id) ON DELETE CASCADE,
amount NUMERIC NOT NULL,
transaction_id TEXT,
payment_method TEXT,
status TEXT NOT NULL DEFAULT 'pending',
buyer_email TEXT,
created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.pubg_account_orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view their own orders" ON public.pubg_account_orders;
CREATE POLICY "Users can view their own orders" ON public.pubg_account_orders
FOR SELECT
USING (auth.uid() = user_id OR buyer_email = (SELECT email FROM public.profiles WHERE id = auth.uid()));
DROP POLICY IF EXISTS "Users can create orders" ON public.pubg_account_orders;
CREATE POLICY "Users can create orders" ON public.pubg_account_orders
FOR INSERT
WITH CHECK (true);
DROP POLICY IF EXISTS "Admins can view all orders" ON public.pubg_account_orders;
CREATE POLICY "Admins can view all orders" ON public.pubg_account_orders
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Admins can update all orders" ON public.pubg_account_orders;
CREATE POLICY "Admins can update all orders" ON public.pubg_account_orders
FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));
DROP TRIGGER IF EXISTS update_pubg_account_orders_updated_at ON public.pubg_account_orders;
CREATE TRIGGER update_pubg_account_orders_updated_at BEFORE UPDATE ON public.pubg_account_orders
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
DROP POLICY IF EXISTS "PUBG account files are publicly accessible" ON storage.objects;
CREATE POLICY "PUBG account files are publicly accessible" ON storage.objects
FOR SELECT
USING (bucket_id = 'pubg-accounts');
DROP POLICY IF EXISTS "Admins can upload PUBG account files" ON storage.objects;
CREATE POLICY "Admins can upload PUBG account files" ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'pubg-accounts' AND has_role(auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Admins can update PUBG account files" ON storage.objects;
CREATE POLICY "Admins can update PUBG account files" ON storage.objects
FOR UPDATE
USING (bucket_id = 'pubg-accounts' AND has_role(auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Admins can delete PUBG account files" ON storage.objects;
CREATE POLICY "Admins can delete PUBG account files" ON storage.objects
FOR DELETE
USING (bucket_id = 'pubg-accounts' AND has_role(auth.uid(), 'admin'::app_role));
ALTER TABLE public.pubg_accounts REPLICA IDENTITY FULL;
ALTER publication supabase_realtime ADD TABLE public.pubg_accounts;
ALTER TABLE public.pubg_accounts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can view all pubg accounts" ON public.pubg_accounts;
CREATE POLICY "Admins can view all pubg accounts" ON public.pubg_accounts
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Admins can create pubg accounts" ON public.pubg_accounts;
CREATE POLICY "Admins can create pubg accounts" ON public.pubg_accounts
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Admins can update pubg accounts" ON public.pubg_accounts;
CREATE POLICY "Admins can update pubg accounts" ON public.pubg_accounts
FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Admins can delete pubg accounts" ON public.pubg_accounts;
CREATE POLICY "Admins can delete pubg accounts" ON public.pubg_accounts
FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Public can view available pubg accounts" ON public.pubg_accounts
FOR SELECT
USING (status = 'available');
CREATE TABLE IF NOT EXISTS public.analytics (
id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
ip_address TEXT NOT NULL,
visit_time TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
date DATE NOT NULL DEFAULT CURRENT_DATE
);
ALTER TABLE public.analytics ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public to insert analytics" ON public.analytics;
CREATE POLICY "Allow public to insert analytics" ON public.analytics
FOR INSERT
WITH CHECK (true);
DROP POLICY IF EXISTS "Admins can read analytics" ON public.analytics;
CREATE POLICY "Admins can read analytics" ON public.analytics
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));
CREATE INDEX IF NOT EXISTS idx_analytics_ip_date ON public.analytics(ip_address, date);
CREATE INDEX IF NOT EXISTS idx_analytics_visit_time ON public.analytics(visit_time);
ALTER TABLE public.analytics REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.analytics;
ALTER TABLE public.page_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_users ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
IF NOT EXISTS (
SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'page_views' AND policyname = 'Public can insert page views'
) THEN
DROP POLICY IF EXISTS "Public can insert page views" ON public.page_views;
CREATE POLICY "Public can insert page views" ON public.page_views
FOR INSERT
WITH CHECK (true);
END IF;
END $$;
DO $$ BEGIN
IF NOT EXISTS (
SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'page_views' AND policyname = 'Admins can select page views'
) THEN
DROP POLICY IF EXISTS "Admins can select page views" ON public.page_views;
CREATE POLICY "Admins can select page views" ON public.page_views
FOR SELECT
USING (has_role(auth.uid(), 'admin'));
END IF;
END $$;
DO $$ BEGIN
IF NOT EXISTS (
SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'live_users' AND policyname = 'Public can insert live users'
) THEN
DROP POLICY IF EXISTS "Public can insert live users" ON public.live_users;
CREATE POLICY "Public can insert live users" ON public.live_users
FOR INSERT
WITH CHECK (true);
END IF;
END $$;
DO $$ BEGIN
IF NOT EXISTS (
SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'live_users' AND policyname = 'Public can update live users'
) THEN
DROP POLICY IF EXISTS "Public can update live users" ON public.live_users;
CREATE POLICY "Public can update live users" ON public.live_users
FOR UPDATE
USING (true)
WITH CHECK (true);
END IF;
END $$;
DO $$ BEGIN
IF NOT EXISTS (
SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'live_users' AND policyname = 'Admins can select live users'
) THEN
DROP POLICY IF EXISTS "Admins can select live users" ON public.live_users;
CREATE POLICY "Admins can select live users" ON public.live_users
FOR SELECT
USING (has_role(auth.uid(), 'admin'));
END IF;
END $$;
DROP POLICY IF EXISTS "Public can insert live users" ON public.live_users;
DROP POLICY IF EXISTS "Public can update live users" ON public.live_users;
CREATE POLICY "Anyone can insert live users" ON public.live_users
FOR INSERT
WITH CHECK (true);
CREATE POLICY "Anyone can update live users" ON public.live_users
FOR UPDATE
USING (true)
WITH CHECK (true);
DROP POLICY IF EXISTS "Admins can select live users" ON public.live_users;
CREATE POLICY "Admins can select live users" ON public.live_users
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Public can insert page views" ON public.page_views;
DROP POLICY IF EXISTS "Anyone can insert page views" ON public.page_views;
CREATE POLICY "Anyone can insert page views" ON public.page_views
FOR INSERT
WITH CHECK (true);
DROP POLICY IF EXISTS "Admins can select page views" ON public.page_views;
CREATE POLICY "Admins can select page views" ON public.page_views
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));
DO $$ BEGIN
IF NOT EXISTS (
SELECT 1 FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'Admins can view all profiles'
) THEN
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
CREATE POLICY "Admins can view all profiles" ON public.profiles
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));
END IF;
END $$;
CREATE TABLE IF NOT EXISTS public.whatsapp_settings (
id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
phone_number TEXT NOT NULL,
is_active BOOLEAN NOT NULL DEFAULT true,
created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.whatsapp_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Only admins can view WhatsApp settings" ON public.whatsapp_settings;
CREATE POLICY "Only admins can view WhatsApp settings" ON public.whatsapp_settings
FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Only admins can update WhatsApp settings" ON public.whatsapp_settings;
CREATE POLICY "Only admins can update WhatsApp settings" ON public.whatsapp_settings
FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Only admins can insert WhatsApp settings" ON public.whatsapp_settings;
CREATE POLICY "Only admins can insert WhatsApp settings" ON public.whatsapp_settings
FOR INSERT
WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP TRIGGER IF EXISTS update_whatsapp_settings_updated_at ON public.whatsapp_settings;
CREATE TRIGGER update_whatsapp_settings_updated_at BEFORE UPDATE ON public.whatsapp_settings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
INSERT INTO public.whatsapp_settings (phone_number, is_active)
VALUES ('+33756757342', true);
INSERT INTO whatsapp_settings (phone_number, is_active)
VALUES ('+447476966269', true);
UPDATE whatsapp_settings
SET is_active = false
WHERE phone_number != '+447476966269';
SELECT 1;
CREATE TABLE IF NOT EXISTS public.blogs (
id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
title TEXT NOT NULL,
slug TEXT NOT NULL UNIQUE,
excerpt TEXT,
content TEXT NOT NULL,
featured_image_url TEXT,
author TEXT DEFAULT 'Midasbuy Team',
published BOOLEAN DEFAULT false,
meta_title TEXT,
meta_description TEXT,
tags TEXT[],
created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.blogs ENABLE ROW LEVEL SECURITY;
DROP TRIGGER IF EXISTS generate_blog_slug ON public.blogs;
CREATE TRIGGER generate_blog_slug BEFORE INSERT OR UPDATE ON public.blogs
FOR EACH ROW
EXECUTE FUNCTION public.generate_slug_from_title();
DROP TRIGGER IF EXISTS update_blogs_updated_at ON public.blogs;
CREATE TRIGGER update_blogs_updated_at BEFORE UPDATE ON public.blogs
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX IF NOT EXISTS idx_blogs_published ON public.blogs(published);
CREATE INDEX IF NOT EXISTS idx_blogs_slug ON public.blogs(slug);
CREATE INDEX IF NOT EXISTS idx_blogs_created_at ON public.blogs(created_at DESC);
CREATE TABLE IF NOT EXISTS public.blogs (
id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
title TEXT NOT NULL,
slug TEXT NOT NULL UNIQUE,
excerpt TEXT,
content TEXT NOT NULL,
featured_image_url TEXT,
author TEXT DEFAULT 'Midasbuy Team',
published BOOLEAN DEFAULT false,
meta_title TEXT,
meta_description TEXT,
tags TEXT[],
created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.blogs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Published blogs are viewable by everyone" ON public.blogs;
CREATE POLICY "Published blogs are viewable by everyone" ON public.blogs
FOR SELECT
USING (published = true);
DROP POLICY IF EXISTS "Admins can manage all blogs" ON public.blogs;
CREATE POLICY "Admins can manage all blogs" ON public.blogs
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));
CREATE OR REPLACE FUNCTION public.generate_slug_from_title()
RETURNS TRIGGER AS $$
BEGIN
IF NEW.slug IS NULL OR NEW.slug = '' THEN
NEW.slug := lower(regexp_replace(regexp_replace(NEW.title, '[^a-zA-Z0-9\s]', '', 'g'), '\s+', '-', 'g'));
END IF;
RETURN NEW;
END;
$$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS generate_blog_slug ON public.blogs;
CREATE TRIGGER generate_blog_slug BEFORE INSERT OR UPDATE ON public.blogs
FOR EACH ROW
EXECUTE FUNCTION public.generate_slug_from_title();
DROP TRIGGER IF EXISTS update_blogs_updated_at ON public.blogs;
CREATE TRIGGER update_blogs_updated_at BEFORE UPDATE ON public.blogs
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX IF NOT EXISTS idx_blogs_published ON public.blogs(published);
CREATE INDEX IF NOT EXISTS idx_blogs_slug ON public.blogs(slug);
CREATE INDEX IF NOT EXISTS idx_blogs_created_at ON public.blogs(created_at DESC);
DROP POLICY IF EXISTS "Public can view available pubg accounts" ON public.pubg_accounts;
CREATE OR REPLACE VIEW public.pubg_accounts_public AS
SELECT
id,
title,
price,
status,
description,
thumbnail_url,
video_url,
video_duration,
discount,
created_at,
updated_at
FROM public.pubg_accounts
WHERE status = 'available';
ALTER VIEW public.pubg_accounts_public SET (security_barrier = true);
CREATE POLICY "Public can view safe account info only" ON public.pubg_accounts
FOR SELECT
USING (
status = 'available'
AND NOT EXISTS (
SELECT login_email, login_password, recovery_info
FROM public.pubg_accounts
WHERE id = pubg_accounts.id
)
);
DROP POLICY IF EXISTS "Public can view safe account info only" ON public.pubg_accounts;
CREATE OR REPLACE FUNCTION public.get_available_accounts()
RETURNS TABLE (
id uuid,
title text,
price numeric,
status text,
description text,
thumbnail_url text,
video_url text,
video_duration integer,
discount numeric,
created_at timestamptz,
updated_at timestamptz
)
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
SELECT
pa.id,
pa.title,
pa.price,
pa.status,
pa.description,
pa.thumbnail_url,
pa.video_url,
pa.video_duration,
pa.discount,
pa.created_at,
pa.updated_at
FROM public.pubg_accounts pa
WHERE pa.status = 'available';
$$;
GRANT EXECUTE ON FUNCTION public.get_available_accounts() TO anon;
GRANT EXECUTE ON FUNCTION public.get_available_accounts() TO authenticated;
COMMENT ON TABLE public.pubg_accounts IS 'SECURITY: Never expose login_email, login_password, or recovery_info columns to public queries. Use application-level filtering.';
DROP VIEW IF EXISTS public.pubg_accounts_public;
CREATE VIEW public.pubg_accounts_public AS
SELECT
id,
title,
price,
status,
description,
thumbnail_url,
video_url,
video_duration,
discount,
created_at,
updated_at
FROM public.pubg_accounts
WHERE status = 'available';
GRANT SELECT ON public.pubg_accounts_public TO anon;
GRANT SELECT ON public.pubg_accounts_public TO authenticated;
CREATE TABLE IF NOT EXISTS public.whatsapp_messages (
id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
message_id TEXT NOT NULL UNIQUE,
sender TEXT,
recipient TEXT,
message TEXT NOT NULL,
type TEXT NOT NULL CHECK (type IN ('incoming', 'outgoing')),
status TEXT CHECK (status IN ('sent', 'delivered', 'read', 'failed')),
sent_at TIMESTAMP WITH TIME ZONE,
created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.whatsapp_messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Only admins can access WhatsApp messages" ON public.whatsapp_messages;
CREATE POLICY "Only admins can access WhatsApp messages" ON public.whatsapp_messages
FOR ALL
USING (
EXISTS (
SELECT 1 FROM public.user_roles
WHERE user_id = auth.uid()
AND role = 'admin'
)
);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_type ON public.whatsapp_messages(type);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_created_at ON public.whatsapp_messages(created_at);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_message_id ON public.whatsapp_messages(message_id);
DROP TRIGGER IF EXISTS update_whatsapp_messages_updated_at ON public.whatsapp_messages;
CREATE TRIGGER update_whatsapp_messages_updated_at BEFORE UPDATE ON public.whatsapp_messages
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
CREATE TABLE IF NOT EXISTS public.whatsapp_conversations (
id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
phone_number TEXT NOT NULL UNIQUE,
contact_name TEXT,
profile_pic_url TEXT,
is_active BOOLEAN DEFAULT true,
last_message_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.whatsapp_messages (
id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
conversation_id UUID NOT NULL REFERENCES public.whatsapp_conversations(id) ON DELETE CASCADE,
message_id TEXT, -- WhatsApp message ID
phone_number TEXT NOT NULL,
message_text TEXT,
message_type TEXT DEFAULT 'text', -- text, image, document, etc.
media_url TEXT,
is_outgoing BOOLEAN NOT NULL DEFAULT false,
status TEXT DEFAULT 'sent', -- sent, delivered, read, failed
timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.whatsapp_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.whatsapp_messages ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_whatsapp_conversations_phone ON public.whatsapp_conversations(phone_number);
CREATE INDEX IF NOT EXISTS idx_whatsapp_conversations_active ON public.whatsapp_conversations(is_active);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_conversation ON public.whatsapp_messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_phone ON public.whatsapp_messages(phone_number);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_timestamp ON public.whatsapp_messages(timestamp DESC);
DROP TRIGGER IF EXISTS update_whatsapp_conversations_updated_at ON public.whatsapp_conversations;
CREATE TRIGGER update_whatsapp_conversations_updated_at BEFORE UPDATE ON public.whatsapp_conversations
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
ALTER TABLE public.whatsapp_conversations REPLICA IDENTITY FULL;
ALTER TABLE public.whatsapp_messages REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.whatsapp_conversations;
ALTER PUBLICATION supabase_realtime ADD TABLE public.whatsapp_messages;
DROP TABLE IF EXISTS public.whatsapp_messages CASCADE;
DROP TABLE IF EXISTS public.whatsapp_settings CASCADE;
CREATE TABLE IF NOT EXISTS public.whatsapp_conversations (
id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
phone_number TEXT NOT NULL UNIQUE,
contact_name TEXT,
profile_pic_url TEXT,
is_active BOOLEAN DEFAULT true,
last_message_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.whatsapp_messages (
id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
conversation_id UUID NOT NULL REFERENCES public.whatsapp_conversations(id) ON DELETE CASCADE,
message_id TEXT, -- WhatsApp message ID
phone_number TEXT NOT NULL,
message_text TEXT,
message_type TEXT DEFAULT 'text', -- text, image, document, etc.
media_url TEXT,
is_outgoing BOOLEAN NOT NULL DEFAULT false,
status TEXT DEFAULT 'sent', -- sent, delivered, read, failed
timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.whatsapp_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.whatsapp_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin can view all conversations" ON public.whatsapp_conversations
FOR SELECT
USING (
EXISTS (
SELECT 1 FROM public.user_roles ur
WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
)
);
CREATE POLICY "Admin can create conversations" ON public.whatsapp_conversations
FOR INSERT
WITH CHECK (
EXISTS (
SELECT 1 FROM public.user_roles ur
WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
)
);
CREATE POLICY "Admin can update conversations" ON public.whatsapp_conversations
FOR UPDATE
USING (
EXISTS (
SELECT 1 FROM public.user_roles ur
WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
)
);
CREATE POLICY "Admin can view all messages" ON public.whatsapp_messages
FOR SELECT
USING (
EXISTS (
SELECT 1 FROM public.user_roles ur
WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
)
);
CREATE POLICY "Admin can create messages" ON public.whatsapp_messages
FOR INSERT
WITH CHECK (
EXISTS (
SELECT 1 FROM public.user_roles ur
WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
)
);
CREATE POLICY "Admin can update messages" ON public.whatsapp_messages
FOR UPDATE
USING (
EXISTS (
SELECT 1 FROM public.user_roles ur
WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
)
);
CREATE INDEX IF NOT EXISTS idx_whatsapp_conversations_phone ON public.whatsapp_conversations(phone_number);
CREATE INDEX IF NOT EXISTS idx_whatsapp_conversations_active ON public.whatsapp_conversations(is_active);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_conversation ON public.whatsapp_messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_phone ON public.whatsapp_messages(phone_number);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_timestamp ON public.whatsapp_messages(timestamp DESC);
DROP TRIGGER IF EXISTS update_whatsapp_conversations_updated_at ON public.whatsapp_conversations;
CREATE TRIGGER update_whatsapp_conversations_updated_at BEFORE UPDATE ON public.whatsapp_conversations
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
ALTER TABLE public.whatsapp_conversations REPLICA IDENTITY FULL;
ALTER TABLE public.whatsapp_messages REPLICA IDENTITY FULL;
DROP POLICY IF EXISTS "Admin can view all conversations" ON public.whatsapp_conversations;
DROP POLICY IF EXISTS "Admin can create conversations" ON public.whatsapp_conversations;
DROP POLICY IF EXISTS "Admin can update conversations" ON public.whatsapp_conversations;
DROP POLICY IF EXISTS "Admin can view all messages" ON public.whatsapp_messages;
DROP POLICY IF EXISTS "Admin can create messages" ON public.whatsapp_messages;
DROP POLICY IF EXISTS "Admin can update messages" ON public.whatsapp_messages;
DROP POLICY IF EXISTS "Admins can manage conversations" ON public.whatsapp_conversations;
CREATE POLICY "Admins can manage conversations" ON public.whatsapp_conversations
FOR ALL
USING (
EXISTS (
SELECT 1 FROM public.user_roles ur
WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
)
)
WITH CHECK (
EXISTS (
SELECT 1 FROM public.user_roles ur
WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
)
);
DROP POLICY IF EXISTS "Admins can manage messages" ON public.whatsapp_messages;
CREATE POLICY "Admins can manage messages" ON public.whatsapp_messages
FOR ALL
USING (
EXISTS (
SELECT 1 FROM public.user_roles ur
WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
)
)
WITH CHECK (
EXISTS (
SELECT 1 FROM public.user_roles ur
WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
)
);
DROP POLICY IF EXISTS "Public conversations access" ON public.conversations;
DROP POLICY IF EXISTS "Users can view their own conversations" ON public.conversations;
CREATE POLICY "Users can view their own conversations" ON public.conversations
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can create their own conversations" ON public.conversations;
CREATE POLICY "Users can create their own conversations" ON public.conversations
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update their own conversations" ON public.conversations;
CREATE POLICY "Users can update their own conversations" ON public.conversations
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can delete their own conversations" ON public.conversations;
CREATE POLICY "Users can delete their own conversations" ON public.conversations
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Admins can view all conversations" ON public.conversations;
CREATE POLICY "Admins can view all conversations" ON public.conversations
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Admins can manage all conversations" ON public.conversations;
CREATE POLICY "Admins can manage all conversations" ON public.conversations
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Public messages access" ON public.chat_messages;
DROP POLICY IF EXISTS "Users can view their own conversation messages" ON public.chat_messages;
CREATE POLICY "Users can view their own conversation messages" ON public.chat_messages
FOR SELECT
TO authenticated
USING (
EXISTS (
SELECT 1 FROM public.conversations
WHERE conversations.id = chat_messages.conversation_id
AND conversations.user_id = auth.uid()
)
);
DROP POLICY IF EXISTS "Users can create messages in their own conversations" ON public.chat_messages;
CREATE POLICY "Users can create messages in their own conversations" ON public.chat_messages
FOR INSERT
TO authenticated
WITH CHECK (
EXISTS (
SELECT 1 FROM public.conversations
WHERE conversations.id = chat_messages.conversation_id
AND conversations.user_id = auth.uid()
)
);
DROP POLICY IF EXISTS "Admins can view all messages" ON public.chat_messages;
CREATE POLICY "Admins can view all messages" ON public.chat_messages
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Admins can manage all messages" ON public.chat_messages;
CREATE POLICY "Admins can manage all messages" ON public.chat_messages
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE TABLE IF NOT EXISTS public.pubg_account_credentials (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
account_id UUID NOT NULL REFERENCES public.pubg_accounts(id) ON DELETE CASCADE,
login_email TEXT,
login_password TEXT,
recovery_info TEXT,
created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
UNIQUE(account_id)
);
ALTER TABLE public.pubg_account_credentials ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can manage credentials" ON public.pubg_account_credentials;
CREATE POLICY "Admins can manage credentials" ON public.pubg_account_credentials
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
INSERT INTO public.pubg_account_credentials (account_id, login_email, login_password, recovery_info)
SELECT id, login_email, login_password, recovery_info
FROM public.pubg_accounts
WHERE login_email IS NOT NULL OR login_password IS NOT NULL OR recovery_info IS NOT NULL;
CREATE OR REPLACE FUNCTION public.get_purchased_account_credentials(p_account_id UUID)
RETURNS TABLE(login_email TEXT, login_password TEXT, recovery_info TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
IF NOT EXISTS (
SELECT 1 FROM public.orders o
JOIN public.pubg_accounts pa ON pa.id = p_account_id
WHERE o.user_id = auth.uid()
AND o.status IN ('completed', 'paid')
AND pa.id = p_account_id
) THEN
RAISE EXCEPTION 'Access denied: No valid purchase found';
END IF;
RETURN QUERY
SELECT pac.login_email, pac.login_password, pac.recovery_info
FROM public.pubg_account_credentials pac
WHERE pac.account_id = p_account_id;
END;
$$;
DROP POLICY IF EXISTS "Public can view available accounts safely" ON public.pubg_accounts;
CREATE POLICY "Public can view available accounts safely" ON public.pubg_accounts
FOR SELECT
USING (
status = 'available'
AND auth.role() IN ('anon', 'authenticated')
);
DROP POLICY IF EXISTS "Anyone can insert live users" ON public.live_users;
DROP POLICY IF EXISTS "Anyone can update live users" ON public.live_users;
DROP POLICY IF EXISTS "Users can insert their own live user record" ON public.live_users;
CREATE POLICY "Users can insert their own live user record" ON public.live_users
FOR INSERT
WITH CHECK (
(auth.uid() IS NULL AND user_id IS NULL) OR
(auth.uid() = user_id)
);
DROP TRIGGER IF EXISTS update_pubg_account_credentials_updated_at ON public.pubg_account_credentials;
CREATE TRIGGER update_pubg_account_credentials_updated_at BEFORE UPDATE ON public.pubg_account_credentials
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
DROP POLICY IF EXISTS "Users can update their own live user record" ON public.live_users;
CREATE POLICY "Users can update their own live user record" ON public.live_users
FOR UPDATE
USING (
(auth.uid() = user_id)
OR
(auth.uid() IS NULL AND user_id IS NULL)
)
WITH CHECK (
(auth.uid() = user_id)
OR
(auth.uid() IS NULL AND user_id IS NULL)
);
DROP POLICY IF EXISTS "Users can select their own live user record" ON public.live_users;
CREATE POLICY "Users can select their own live user record" ON public.live_users
FOR SELECT
USING ((auth.uid() = user_id) OR ((auth.uid() IS NULL) AND (user_id IS NULL)));
INSERT INTO page_meta (
page_id,
path,
title,
meta_title,
meta_description,
meta_keywords,
canonical_url,
og_image_url
) VALUES (
'bgmi',
'/bgmi',
'BGMI UC',
'BGMI UC | Buy Battlegrounds Mobile India UC ₹83 - Midasbuy Official | Cheapest BGMI Unknown Cash',
'⚡ Buy BGMI UC at Lowest Price ₹83 | Official Midasbuy BGMI Store | Instant Delivery in 2 Minutes | 100% Safe Payment | Battlegrounds Mobile India Unknown Cash | Best BGMI UC Deals India | 24/7 Support | 50 Lakh+ Happy BGMI Players',
'BGMI, BGMI UC, Midasbuy BGMI, buy BGMI UC, Battlegrounds Mobile India, BGMI Unknown Cash, BGMI UC India, cheapest BGMI UC, BGMI UC ₹83',
'/bgmi',
'/lovable-uploads/5b1c2388-538d-4898-9cfa-21f6551e25ef.png'
) ON CONFLICT (page_id)
DO UPDATE SET
meta_title = EXCLUDED.meta_title,
meta_description = EXCLUDED.meta_description,
meta_keywords = EXCLUDED.meta_keywords,
canonical_url = EXCLUDED.canonical_url,
og_image_url = EXCLUDED.og_image_url,
updated_at = NOW();
UPDATE page_meta
SET
meta_title = 'Midasbuy Official',
meta_description = 'Official Midasbuy - #1 trusted gaming store for PUBG Mobile UC & Free Fire Diamonds. ⚡ Instant delivery, secure payments, best prices worldwide.',
updated_at = now()
WHERE page_id = 'home' AND path = '/';
UPDATE page_meta
SET
meta_title = 'Midasbuy PUBG Mobile UC Cheap |60% discount & VIP 30% extra UC',
meta_description = 'As the official PUBG Mobile top-up platform, we''re offering exclusive discounts on UC purchases. Get over 60% off when you buy 3896+ UC packs - this special deal',
updated_at = now()
WHERE page_id = 'home' AND path = '/';
CREATE TABLE IF NOT EXISTS public.site_banners (
id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
banner_key TEXT NOT NULL UNIQUE,
title TEXT NOT NULL,
description TEXT,
image_url TEXT NOT NULL,
page_name TEXT NOT NULL,
device_type TEXT NOT NULL CHECK (device_type IN ('mobile', 'desktop', 'both')),
is_active BOOLEAN NOT NULL DEFAULT true,
display_order INTEGER DEFAULT 0,
created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.site_banners ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view active banners" ON public.site_banners;
CREATE POLICY "Anyone can view active banners" ON public.site_banners
FOR SELECT
USING (is_active = true);
DROP POLICY IF EXISTS "Admins can insert banners" ON public.site_banners;
CREATE POLICY "Admins can insert banners" ON public.site_banners
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can update banners" ON public.site_banners;
CREATE POLICY "Admins can update banners" ON public.site_banners
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can delete banners" ON public.site_banners;
CREATE POLICY "Admins can delete banners" ON public.site_banners
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));
DROP TRIGGER IF EXISTS update_site_banners_updated_at ON public.site_banners;
CREATE TRIGGER update_site_banners_updated_at BEFORE UPDATE ON public.site_banners
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
INSERT INTO public.site_banners (banner_key, title, description, image_url, page_name, device_type, display_order) VALUES
('pubg_uc_mobile', 'PUBG UC Mobile Banner', 'Mobile banner for PUBG UC page', '/pubg-mobile-banner-latest.jpg', 'PUBG UC', 'mobile', 1),
('pubg_uc_desktop', 'PUBG UC Desktop Banner', 'Desktop banner for PUBG UC page', '/lovable-uploads/0d9b0111-17db-4849-ac7d-173eeafc2a91.png', 'PUBG UC', 'desktop', 2),
('honor_of_kings_mobile', 'Honor of Kings Mobile Banner', 'Mobile banner for Honor of Kings page', '/lovable-uploads/b8b7e3d6-09e1-4f74-bd99-8c9e23c4e2e9.png', 'Honor of Kings', 'mobile', 3),
('honor_of_kings_desktop', 'Honor of Kings Desktop Banner', 'Desktop banner for Honor of Kings page', '/lovable-uploads/91e8f16f-be1d-4fb7-961e-3f43cc4085c3.png', 'Honor of Kings', 'desktop', 4);
CREATE TABLE IF NOT EXISTS public.profiles (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
user_id UUID UNIQUE NOT NULL,
email TEXT,
full_name TEXT,
phone TEXT,
status TEXT DEFAULT 'active',
blocked_at TIMESTAMPTZ,
total_orders INTEGER DEFAULT 0,
total_spent DECIMAL(10,2) DEFAULT 0,
created_at TIMESTAMPTZ DEFAULT now(),
updated_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE TABLE IF NOT EXISTS public.user_roles (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
user_id UUID NOT NULL,
role TEXT NOT NULL,
created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE TABLE IF NOT EXISTS public.uc_packages (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
name TEXT NOT NULL,
uc_amount INTEGER NOT NULL,
price DECIMAL(10,2) NOT NULL,
discount_percentage INTEGER DEFAULT 0,
popular BOOLEAN DEFAULT false,
created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.uc_packages ENABLE ROW LEVEL SECURITY;
CREATE TABLE IF NOT EXISTS public.orders (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
user_id UUID NOT NULL,
package_id UUID REFERENCES public.uc_packages(id),
player_id TEXT,
status TEXT DEFAULT 'pending',
price DECIMAL(10,2),
payment_method TEXT,
payment_screenshot_url TEXT,
transaction_id TEXT,
created_at TIMESTAMPTZ DEFAULT now(),
updated_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE TABLE IF NOT EXISTS public.blogs (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
title TEXT NOT NULL,
slug TEXT UNIQUE NOT NULL,
excerpt TEXT,
content TEXT,
author TEXT,
published BOOLEAN DEFAULT false,
tags TEXT[],
meta_title TEXT,
meta_description TEXT,
featured_image_url TEXT,
created_at TIMESTAMPTZ DEFAULT now(),
updated_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.blogs ENABLE ROW LEVEL SECURITY;
CREATE TABLE IF NOT EXISTS public.pubg_accounts (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
title TEXT NOT NULL,
description TEXT,
price DECIMAL(10,2) NOT NULL,
video_url TEXT,
thumbnail_url TEXT,
video_duration INTEGER,
status TEXT DEFAULT 'available',
created_at TIMESTAMPTZ DEFAULT now(),
updated_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.pubg_accounts ENABLE ROW LEVEL SECURITY;
CREATE TABLE IF NOT EXISTS public.pubg_account_credentials (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
account_id UUID REFERENCES public.pubg_accounts(id) ON DELETE CASCADE,
email TEXT NOT NULL,
password TEXT NOT NULL,
created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.pubg_account_credentials ENABLE ROW LEVEL SECURITY;
CREATE TABLE IF NOT EXISTS public.page_meta (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
page_id TEXT UNIQUE NOT NULL,
title TEXT,
path TEXT,
description TEXT,
keywords TEXT,
canonical_url TEXT,
og_image_url TEXT,
created_at TIMESTAMPTZ DEFAULT now(),
updated_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.page_meta ENABLE ROW LEVEL SECURITY;
CREATE TABLE IF NOT EXISTS public.page_views (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
page_path TEXT NOT NULL,
user_id UUID,
session_id TEXT,
referrer TEXT,
created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.page_views ENABLE ROW LEVEL SECURITY;
CREATE TABLE IF NOT EXISTS public.live_users (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
user_id UUID,
session_id TEXT UNIQUE NOT NULL,
page_path TEXT,
last_seen TIMESTAMPTZ DEFAULT now(),
created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.live_users ENABLE ROW LEVEL SECURITY;
CREATE TABLE IF NOT EXISTS public.admin_actions (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
admin_id UUID NOT NULL,
action_type TEXT NOT NULL,
target_id TEXT,
details JSONB,
created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.admin_actions ENABLE ROW LEVEL SECURITY;
CREATE TABLE IF NOT EXISTS public.site_banners (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
banner_key TEXT UNIQUE NOT NULL,
page_name TEXT NOT NULL,
device_type TEXT DEFAULT 'desktop',
image_url TEXT NOT NULL,
title TEXT,
description TEXT,
is_active BOOLEAN DEFAULT true,
display_order INTEGER DEFAULT 0,
created_at TIMESTAMPTZ DEFAULT now(),
updated_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.site_banners ENABLE ROW LEVEL SECURITY;
DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DROP TRIGGER IF EXISTS update_orders_updated_at ON public.orders;
CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DROP TRIGGER IF EXISTS update_blogs_updated_at ON public.blogs;
CREATE TRIGGER update_blogs_updated_at BEFORE UPDATE ON public.blogs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DROP TRIGGER IF EXISTS update_pubg_accounts_updated_at ON public.pubg_accounts;
CREATE TRIGGER update_pubg_accounts_updated_at BEFORE UPDATE ON public.pubg_accounts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DROP TRIGGER IF EXISTS update_page_meta_updated_at ON public.page_meta;
CREATE TRIGGER update_page_meta_updated_at BEFORE UPDATE ON public.page_meta FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DROP TRIGGER IF EXISTS update_site_banners_updated_at ON public.site_banners;
CREATE TRIGGER update_site_banners_updated_at BEFORE UPDATE ON public.site_banners FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DO $$
BEGIN
DROP POLICY IF EXISTS "Profiles viewable by admins" ON public.profiles;
DROP POLICY IF EXISTS "Profiles updatable by admins" ON public.profiles;
DROP POLICY IF EXISTS "Profiles insertable by anyone" ON public.profiles;
DROP POLICY IF EXISTS "User roles viewable by all" ON public.user_roles;
DROP POLICY IF EXISTS "User roles manageable by admins" ON public.user_roles;
DROP POLICY IF EXISTS "UC packages viewable by all" ON public.uc_packages;
DROP POLICY IF EXISTS "UC packages manageable by admins" ON public.uc_packages;
DROP POLICY IF EXISTS "Orders viewable by all" ON public.orders;
DROP POLICY IF EXISTS "Orders insertable by all" ON public.orders;
DROP POLICY IF EXISTS "Orders updatable by admins" ON public.orders;
DROP POLICY IF EXISTS "Blogs viewable by all" ON public.blogs;
DROP POLICY IF EXISTS "Blogs manageable by admins" ON public.blogs;
DROP POLICY IF EXISTS "PUBG accounts viewable by all" ON public.pubg_accounts;
DROP POLICY IF EXISTS "PUBG accounts manageable by admins" ON public.pubg_accounts;
DROP POLICY IF EXISTS "PUBG credentials viewable by admins" ON public.pubg_account_credentials;
DROP POLICY IF EXISTS "PUBG credentials manageable by admins" ON public.pubg_account_credentials;
DROP POLICY IF EXISTS "Page meta viewable by all" ON public.page_meta;
DROP POLICY IF EXISTS "Page meta manageable by admins" ON public.page_meta;
DROP POLICY IF EXISTS "Page views insertable by all" ON public.page_views;
DROP POLICY IF EXISTS "Page views viewable by admins" ON public.page_views;
DROP POLICY IF EXISTS "Live users viewable by all" ON public.live_users;
DROP POLICY IF EXISTS "Live users manageable by all" ON public.live_users;
DROP POLICY IF EXISTS "Admin actions viewable by admins" ON public.admin_actions;
DROP POLICY IF EXISTS "Admin actions insertable by admins" ON public.admin_actions;
DROP POLICY IF EXISTS "Site banners viewable by all" ON public.site_banners;
DROP POLICY IF EXISTS "Site banners manageable by admins" ON public.site_banners;
END $$;
CREATE POLICY "Profiles viewable by admins" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Profiles updatable by admins" ON public.profiles FOR UPDATE USING (true);
DROP POLICY IF EXISTS "Profiles insertable by anyone" ON public.profiles;
CREATE POLICY "Profiles insertable by anyone" ON public.profiles FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "User roles viewable by all" ON public.user_roles;
CREATE POLICY "User roles viewable by all" ON public.user_roles FOR SELECT USING (true);
DROP POLICY IF EXISTS "User roles manageable by admins" ON public.user_roles;
CREATE POLICY "User roles manageable by admins" ON public.user_roles FOR ALL USING (true);
CREATE POLICY "Orders viewable by all" ON public.orders FOR SELECT USING (true);
DROP POLICY IF EXISTS "Orders insertable by all" ON public.orders;
CREATE POLICY "Orders insertable by all" ON public.orders FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Orders updatable by admins" ON public.orders;
CREATE POLICY "Orders updatable by admins" ON public.orders FOR UPDATE USING (true);
DROP POLICY IF EXISTS "Blogs viewable by all" ON public.blogs;
CREATE POLICY "Blogs viewable by all" ON public.blogs FOR SELECT USING (true);
DROP POLICY IF EXISTS "PUBG credentials viewable by admins" ON public.pubg_account_credentials;
CREATE POLICY "PUBG credentials viewable by admins" ON public.pubg_account_credentials FOR SELECT USING (true);
DROP POLICY IF EXISTS "Page views viewable by admins" ON public.page_views;
CREATE POLICY "Page views viewable by admins" ON public.page_views FOR SELECT USING (true);
DROP POLICY IF EXISTS "Live users viewable by all" ON public.live_users;
CREATE POLICY "Live users viewable by all" ON public.live_users FOR SELECT USING (true);
DROP POLICY IF EXISTS "Live users manageable by all" ON public.live_users;
CREATE POLICY "Live users manageable by all" ON public.live_users FOR ALL USING (true);
DROP POLICY IF EXISTS "Admin actions viewable by admins" ON public.admin_actions;
CREATE POLICY "Admin actions viewable by admins" ON public.admin_actions FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admin actions insertable by admins" ON public.admin_actions;
CREATE POLICY "Admin actions insertable by admins" ON public.admin_actions FOR INSERT WITH CHECK (true);
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
NEW.updated_at = now();
RETURN NEW;
END;
$$;
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
RETURN EXISTS (
SELECT 1 FROM public.user_roles
WHERE user_id = _user_id AND role = _role
);
END;
$$;
CREATE OR REPLACE FUNCTION public.log_admin_action(
p_admin_id UUID,
p_action_type TEXT,
p_target_id TEXT DEFAULT NULL,
p_details JSONB DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
INSERT INTO public.admin_actions (admin_id, action_type, target_id, details)
VALUES (p_admin_id, p_action_type, p_target_id, p_details);
END;
$$;
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
INSERT INTO public.profiles (user_id, email, full_name)
VALUES (
NEW.id,
NEW.email,
COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', '')
);
RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();
ALTER TABLE public.page_views
DROP COLUMN IF EXISTS page_path,
ADD COLUMN IF NOT EXISTS path TEXT;
ALTER TABLE public.live_users
DROP COLUMN IF EXISTS page_path,
ADD COLUMN IF NOT EXISTS path TEXT,
ADD COLUMN IF NOT EXISTS user_agent TEXT;
CREATE TABLE IF NOT EXISTS public.analytics (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
ip_address TEXT,
date DATE DEFAULT CURRENT_DATE,
views INTEGER DEFAULT 1,
created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.analytics ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Analytics viewable by all" ON public.analytics;
CREATE POLICY "Analytics viewable by all" ON public.analytics FOR SELECT USING (true);
DROP POLICY IF EXISTS "Analytics updatable by all" ON public.analytics;
CREATE POLICY "Analytics updatable by all" ON public.analytics FOR UPDATE USING (true);
DO $$
DECLARE
v_user_id uuid;
BEGIN
SELECT id INTO v_user_id FROM auth.users WHERE email = 'ayubkhanzsa@gmail.com';
IF v_user_id IS NOT NULL THEN
DELETE FROM public.user_roles WHERE user_id = v_user_id;
INSERT INTO public.user_roles (user_id, role) VALUES (v_user_id, 'admin');
END IF;
END $$;
DROP POLICY IF EXISTS "Public can view site assets" ON storage.objects;
CREATE POLICY "Public can view site assets" ON storage.objects FOR SELECT
USING (bucket_id = 'site-assets');
DROP POLICY IF EXISTS "Authenticated users can upload site assets" ON storage.objects;
CREATE POLICY "Authenticated users can upload site assets" ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'site-assets');
DROP POLICY IF EXISTS "Authenticated users can update site assets" ON storage.objects;
CREATE POLICY "Authenticated users can update site assets" ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'site-assets');
DROP POLICY IF EXISTS "Authenticated users can delete site assets" ON storage.objects;
CREATE POLICY "Authenticated users can delete site assets" ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'site-assets');
DELETE FROM public.site_banners
WHERE page_name = 'PUBG UC' AND device_type = 'desktop';
INSERT INTO public.site_banners (
banner_key,
page_name,
device_type,
image_url,
title,
description,
is_active,
display_order
) VALUES (
'pubg_uc_desktop',
'PUBG UC',
'desktop',
'/pubg-uc-desktop-banner.jpg',
'PUBG UC Desktop Banner',
'Main desktop banner for PUBG UC page',
true,
0
);
CREATE TABLE IF NOT EXISTS public.chat_history (
id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
user_id UUID NOT NULL,
messages JSONB NOT NULL DEFAULT '[]'::jsonb,
created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.chat_history ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view their own chat history" ON public.chat_history;
CREATE POLICY "Users can view their own chat history" ON public.chat_history
FOR SELECT
USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert their own chat history" ON public.chat_history;
CREATE POLICY "Users can insert their own chat history" ON public.chat_history
FOR INSERT
WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update their own chat history" ON public.chat_history;
CREATE POLICY "Users can update their own chat history" ON public.chat_history
FOR UPDATE
USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can delete their own chat history" ON public.chat_history;
CREATE POLICY "Users can delete their own chat history" ON public.chat_history
FOR DELETE
USING (auth.uid() = user_id);
DROP TRIGGER IF EXISTS update_chat_history_updated_at ON public.chat_history;
CREATE TRIGGER update_chat_history_updated_at BEFORE UPDATE ON public.chat_history
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
ALTER TABLE public.page_views
ADD COLUMN IF NOT EXISTS user_agent TEXT,
ADD COLUMN IF NOT EXISTS country_name TEXT,
ADD COLUMN IF NOT EXISTS device_type TEXT;
CREATE INDEX IF NOT EXISTS idx_page_views_created_at ON public.page_views(created_at);
CREATE INDEX IF NOT EXISTS idx_page_views_country ON public.page_views(country_name);
CREATE INDEX IF NOT EXISTS idx_page_views_path ON public.page_views(path);
DROP POLICY IF EXISTS "Profiles viewable by admins" ON public.profiles;
DROP POLICY IF EXISTS "Users view own profile or admins view all" ON public.profiles;
CREATE POLICY "Users view own profile or admins view all" ON public.profiles
FOR SELECT
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Profiles updatable by admins" ON public.profiles;
DROP POLICY IF EXISTS "Users update own profile or admins update all" ON public.profiles;
CREATE POLICY "Users update own profile or admins update all" ON public.profiles
FOR UPDATE
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Orders viewable by all" ON public.orders;
DROP POLICY IF EXISTS "Users view own orders or admins view all" ON public.orders;
CREATE POLICY "Users view own orders or admins view all" ON public.orders
FOR SELECT
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
user_id UUID NOT NULL,
endpoint TEXT NOT NULL,
p256dh TEXT NOT NULL,
auth TEXT NOT NULL,
created_at TIMESTAMPTZ DEFAULT now(),
UNIQUE(user_id, endpoint)
);
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can insert own subscriptions" ON public.push_subscriptions;
CREATE POLICY "Users can insert own subscriptions" ON public.push_subscriptions
FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can view own subscriptions" ON public.push_subscriptions;
CREATE POLICY "Users can view own subscriptions" ON public.push_subscriptions
FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can delete own subscriptions" ON public.push_subscriptions;
CREATE POLICY "Users can delete own subscriptions" ON public.push_subscriptions
FOR DELETE USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Admins can view all subscriptions" ON public.push_subscriptions;
CREATE POLICY "Admins can view all subscriptions" ON public.push_subscriptions
FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE TABLE IF NOT EXISTS public.notifications (
id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
title TEXT NOT NULL,
message TEXT NOT NULL,
type TEXT NOT NULL DEFAULT 'announcement',
icon_url TEXT,
action_url TEXT,
sent_by UUID REFERENCES auth.users(id),
sent_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.user_notifications (
id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
notification_id UUID NOT NULL REFERENCES public.notifications(id) ON DELETE CASCADE,
user_id UUID NOT NULL,
read BOOLEAN NOT NULL DEFAULT false,
read_at TIMESTAMP WITH TIME ZONE,
delivered BOOLEAN NOT NULL DEFAULT false,
delivered_at TIMESTAMP WITH TIME ZONE,
created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_notifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Notifications viewable by all authenticated users" ON public.notifications;
CREATE POLICY "Notifications viewable by all authenticated users" ON public.notifications
FOR SELECT
USING (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "Notifications insertable by admins" ON public.notifications;
CREATE POLICY "Notifications insertable by admins" ON public.notifications
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Notifications deletable by admins" ON public.notifications;
CREATE POLICY "Notifications deletable by admins" ON public.notifications
FOR DELETE
USING (has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Users can view their own notifications" ON public.user_notifications;
CREATE POLICY "Users can view their own notifications" ON public.user_notifications
FOR SELECT
USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update their own notifications (mark as read)" ON public.user_notifications;
CREATE POLICY "Users can update their own notifications (mark as read)" ON public.user_notifications
FOR UPDATE
USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "User notifications insertable by admins" ON public.user_notifications;
CREATE POLICY "User notifications insertable by admins" ON public.user_notifications
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'));
CREATE INDEX IF NOT EXISTS idx_user_notifications_user_id ON public.user_notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_user_notifications_notification_id ON public.user_notifications(notification_id);
CREATE INDEX IF NOT EXISTS idx_user_notifications_read ON public.user_notifications(read);
CREATE INDEX IF NOT EXISTS idx_notifications_sent_at ON public.notifications(sent_at DESC);
CREATE TABLE IF NOT EXISTS public.admin_notification_history (
id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
event_type TEXT NOT NULL,
title TEXT NOT NULL,
body TEXT NOT NULL,
order_id TEXT,
package_name TEXT,
price NUMERIC,
player_id TEXT,
sent_to_count INTEGER DEFAULT 0,
total_admins INTEGER DEFAULT 0,
created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.admin_notification_history ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admin notification history viewable by admins" ON public.admin_notification_history;
CREATE POLICY "Admin notification history viewable by admins" ON public.admin_notification_history
FOR SELECT
USING (has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admin notification history insertable" ON public.admin_notification_history;
CREATE POLICY "Admin notification history insertable" ON public.admin_notification_history
FOR INSERT
WITH CHECK (true);
ALTER TABLE public.orders REPLICA IDENTITY FULL;
DO $$
BEGIN
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
EXCEPTION
WHEN duplicate_object THEN
RAISE NOTICE 'public.orders is already in supabase_realtime publication';
END;
$$;
ALTER TABLE public.site_banners
ADD COLUMN IF NOT EXISTS position_x INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS position_y INTEGER DEFAULT 0;
INSERT INTO public.site_banners (banner_key, title, page_name, device_type, image_url, is_active, display_order, position_x, position_y)
VALUES ('pubg_uc_characters', 'PUBG Characters Image (Mobile)', 'PUBG UC', 'mobile', '/assets/pubg-characters-banner.png', true, 2, 0, 0)
ON CONFLICT (banner_key) DO NOTHING;
ALTER TABLE public.site_banners ADD COLUMN IF NOT EXISTS zoom_level numeric DEFAULT 100;
UPDATE public.site_banners SET zoom_level = 100 WHERE zoom_level IS NULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.site_banners;
ALTER TABLE public.site_banners
ADD COLUMN IF NOT EXISTS light_intensity integer DEFAULT 45,
ADD COLUMN IF NOT EXISTS light_color text DEFAULT '#003C78',
ADD COLUMN IF NOT EXISTS light_spread integer DEFAULT 70,
ADD COLUMN IF NOT EXISTS light_enabled boolean DEFAULT true;
CREATE TABLE IF NOT EXISTS public.saved_cards (
id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
user_id UUID NOT NULL,
card_last_four VARCHAR(4) NOT NULL,
card_type VARCHAR(20) NOT NULL DEFAULT 'visa',
expiry_month VARCHAR(2) NOT NULL,
expiry_year VARCHAR(2) NOT NULL,
cardholder_name TEXT NOT NULL,
is_default BOOLEAN DEFAULT false,
created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.saved_cards ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view their own saved cards" ON public.saved_cards;
CREATE POLICY "Users can view their own saved cards" ON public.saved_cards
FOR SELECT
USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can create their own saved cards" ON public.saved_cards;
CREATE POLICY "Users can create their own saved cards" ON public.saved_cards
FOR INSERT
WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update their own saved cards" ON public.saved_cards;
CREATE POLICY "Users can update their own saved cards" ON public.saved_cards
FOR UPDATE
USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can delete their own saved cards" ON public.saved_cards;
CREATE POLICY "Users can delete their own saved cards" ON public.saved_cards
FOR DELETE
USING (auth.uid() = user_id);
DROP TRIGGER IF EXISTS update_saved_cards_updated_at ON public.saved_cards;
CREATE TRIGGER update_saved_cards_updated_at BEFORE UPDATE ON public.saved_cards
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
CREATE EXTENSION IF NOT EXISTS pg_cron;
SELECT cron.schedule(
'cleanup-old-pending-failed-orders',
'0 * * * *', -- Every hour at minute 0
$$SELECT public.delete_old_pending_failed_orders();$$
);
DROP POLICY IF EXISTS "Users can delete their own pending or failed orders" ON public.orders;
CREATE POLICY "Users can delete their own pending or failed orders" ON public.orders
FOR DELETE
USING (
auth.uid() = user_id
AND status IN ('pending', 'processing', 'failed')
);
CREATE TABLE IF NOT EXISTS public.customer_inquiries (
id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
name TEXT NOT NULL,
email TEXT NOT NULL,
subject TEXT NOT NULL,
message TEXT NOT NULL,
is_read BOOLEAN DEFAULT false,
created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.customer_inquiries ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can view all inquiries" ON public.customer_inquiries;
CREATE POLICY "Admins can view all inquiries" ON public.customer_inquiries
FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Anyone can submit inquiries" ON public.customer_inquiries;
CREATE POLICY "Anyone can submit inquiries" ON public.customer_inquiries
FOR INSERT
WITH CHECK (true);
DROP TRIGGER IF EXISTS update_customer_inquiries_updated_at ON public.customer_inquiries;
CREATE TRIGGER update_customer_inquiries_updated_at BEFORE UPDATE ON public.customer_inquiries
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
ALTER PUBLICATION supabase_realtime ADD TABLE public.customer_inquiries;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS currency_code text DEFAULT 'PKR';
CREATE INDEX IF NOT EXISTS idx_orders_transaction_id ON public.orders(transaction_id);
CREATE INDEX IF NOT EXISTS idx_orders_user_status ON public.orders(user_id, status);
ALTER TABLE public.admin_notification_history ADD COLUMN IF NOT EXISTS currency_code text DEFAULT 'PKR';
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS email_sent_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;
CREATE TABLE IF NOT EXISTS public.redeem_codes (
id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
player_id TEXT NOT NULL,
username TEXT,
redeem_code TEXT NOT NULL,
status TEXT NOT NULL DEFAULT 'pending',
created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
reviewed_at TIMESTAMP WITH TIME ZONE,
reviewed_by UUID,
notes TEXT
);
ALTER TABLE public.redeem_codes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can view all redeem codes" ON public.redeem_codes;
CREATE POLICY "Admins can view all redeem codes" ON public.redeem_codes
FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can update redeem codes" ON public.redeem_codes;
CREATE POLICY "Admins can update redeem codes" ON public.redeem_codes
FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Anyone can submit redeem codes" ON public.redeem_codes;
CREATE POLICY "Anyone can submit redeem codes" ON public.redeem_codes
FOR INSERT
WITH CHECK (true);
DROP POLICY IF EXISTS "Admins can delete redeem codes" ON public.redeem_codes;
CREATE POLICY "Admins can delete redeem codes" ON public.redeem_codes
FOR DELETE
USING (public.has_role(auth.uid(), 'admin'));
DROP TRIGGER IF EXISTS update_redeem_codes_updated_at ON public.redeem_codes;
CREATE TRIGGER update_redeem_codes_updated_at BEFORE UPDATE ON public.redeem_codes
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX IF NOT EXISTS idx_redeem_codes_status ON public.redeem_codes(status);
CREATE INDEX IF NOT EXISTS idx_redeem_codes_created_at ON public.redeem_codes(created_at DESC);
ALTER TABLE public.customer_inquiries
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_review', 'approved', 'rejected'));
ALTER TABLE public.customer_inquiries
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
CREATE INDEX IF NOT EXISTS idx_customer_inquiries_user_id ON public.customer_inquiries(user_id);
CREATE INDEX IF NOT EXISTS idx_customer_inquiries_status ON public.customer_inquiries(status);
DROP POLICY IF EXISTS "Users can view their own inquiries" ON public.customer_inquiries;
CREATE POLICY "Users can view their own inquiries" ON public.customer_inquiries
FOR SELECT
USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can create their own inquiries" ON public.customer_inquiries;
CREATE POLICY "Users can create their own inquiries" ON public.customer_inquiries
FOR INSERT
WITH CHECK (auth.uid() = user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_redeem_codes_unique_code
ON public.redeem_codes(redeem_code);
CREATE OR REPLACE FUNCTION public.submit_redeem_code(
p_player_id TEXT,
p_username TEXT,
p_redeem_code TEXT
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
v_existing RECORD;
v_new_id UUID;
BEGIN
SELECT id, status INTO v_existing
FROM redeem_codes
WHERE redeem_code = p_redeem_code
LIMIT 1;
IF v_existing IS NOT NULL THEN
RETURN jsonb_build_object(
'success', false,
'duplicate', true,
'status', v_existing.status
);
END IF;
BEGIN
INSERT INTO redeem_codes (player_id, username, redeem_code, status)
VALUES (p_player_id, p_username, p_redeem_code, 'pending')
RETURNING id INTO v_new_id;
RETURN jsonb_build_object(
'success', true,
'duplicate', false,
'id', v_new_id
);
EXCEPTION WHEN unique_violation THEN
RETURN jsonb_build_object(
'success', false,
'duplicate', true,
'status', 'pending'
);
END;
END;
$$;
DROP FUNCTION IF EXISTS public.submit_redeem_code(text, text, text);
CREATE TABLE IF NOT EXISTS public.redeem_codes_archive (
id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
original_id uuid NOT NULL,
player_id text NOT NULL,
username text,
redeem_code text NOT NULL,
status text NOT NULL DEFAULT 'pending',
notes text,
created_at timestamp with time zone NOT NULL DEFAULT now(),
updated_at timestamp with time zone NOT NULL DEFAULT now(),
reviewed_at timestamp with time zone,
reviewed_by uuid,
archived_at timestamp with time zone NOT NULL DEFAULT now(),
archived_by uuid
);
ALTER TABLE public.redeem_codes_archive ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
IF NOT EXISTS (
SELECT 1 FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'redeem_codes_archive' AND policyname = 'Archived codes viewable by admins'
) THEN
DROP POLICY IF EXISTS "Archived codes viewable by admins" ON public.redeem_codes_archive;
CREATE POLICY "Archived codes viewable by admins" ON public.redeem_codes_archive
FOR SELECT
USING (has_role(auth.uid(), 'admin'));
END IF;
IF NOT EXISTS (
SELECT 1 FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'redeem_codes_archive' AND policyname = 'Archived codes insertable by admins'
) THEN
DROP POLICY IF EXISTS "Archived codes insertable by admins" ON public.redeem_codes_archive;
CREATE POLICY "Archived codes insertable by admins" ON public.redeem_codes_archive
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'));
END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS redeem_codes_redeem_code_uidx
ON public.redeem_codes (redeem_code);
CREATE UNIQUE INDEX IF NOT EXISTS redeem_codes_archive_redeem_code_uidx
ON public.redeem_codes_archive (redeem_code);
CREATE OR REPLACE FUNCTION public.grant_role_by_email(user_email TEXT, target_role TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
target_user_id UUID;
result_message TEXT;
BEGIN
SELECT id INTO target_user_id
FROM auth.users
WHERE email = user_email
LIMIT 1;
IF target_user_id IS NULL THEN
SELECT user_id INTO target_user_id
FROM public.profiles
WHERE profiles.email = user_email
LIMIT 1;
END IF;
IF target_user_id IS NULL THEN
RETURN json_build_object(
'success', false,
'message', 'User with this email not found. User must sign up first.'
);
END IF;
IF EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = target_user_id AND role = target_role) THEN
RETURN json_build_object(
'success', false,
'message', 'User already has this role.'
);
END IF;
INSERT INTO public.user_roles (user_id, role)
VALUES (target_user_id, target_role)
ON CONFLICT (user_id, role) DO NOTHING;
RETURN json_build_object(
'success', true,
'message', 'Role granted successfully.',
'user_id', target_user_id
);
END;
$$;
CREATE OR REPLACE FUNCTION public.revoke_role_by_email(user_email TEXT, target_role TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
target_user_id UUID;
BEGIN
SELECT id INTO target_user_id
FROM auth.users
WHERE email = user_email
LIMIT 1;
IF target_user_id IS NULL THEN
SELECT user_id INTO target_user_id
FROM public.profiles
WHERE profiles.email = user_email
LIMIT 1;
END IF;
IF target_user_id IS NULL THEN
RETURN json_build_object(
'success', false,
'message', 'User with this email not found.'
);
END IF;
IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = target_user_id AND role = target_role) THEN
RETURN json_build_object(
'success', false,
'message', 'User does not have this role.'
);
END IF;
DELETE FROM public.user_roles
WHERE user_id = target_user_id AND role = target_role;
RETURN json_build_object(
'success', true,
'message', 'Role revoked successfully.',
'user_id', target_user_id
);
END;
$$;
CREATE EXTENSION IF NOT EXISTS pg_cron;
SELECT cron.unschedule('delete-old-pending-orders') WHERE EXISTS (
SELECT 1 FROM cron.job WHERE jobname = 'delete-old-pending-orders'
);
SELECT cron.schedule(
'delete-old-pending-orders',
'*/15 * * * *',
$$SELECT public.delete_old_pending_failed_orders()$$
);
CREATE TABLE IF NOT EXISTS public.orders_archive (
id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
original_id UUID NOT NULL,
user_id UUID NOT NULL,
package_id UUID NULL,
price NUMERIC NULL,
status TEXT NULL,
payment_method TEXT NULL,
transaction_id TEXT NULL,
player_id TEXT NULL,
currency_code TEXT NULL,
email_sent_at TIMESTAMPTZ NULL,
product_type TEXT NULL,
product_name TEXT NULL,
product_code TEXT NULL,
product_amount TEXT NULL,
pkr_amount NUMERIC NULL,
exchange_rate NUMERIC NULL,
payment_screenshot_url TEXT NULL,
original_created_at TIMESTAMPTZ NULL,
original_updated_at TIMESTAMPTZ NULL,
archived_at TIMESTAMPTZ NOT NULL DEFAULT now(),
archived_reason TEXT NULL -- 'pending_timeout', 'failed_timeout', etc.
);
ALTER TABLE public.orders_archive ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can view archived orders" ON public.orders_archive;
CREATE POLICY "Admins can view archived orders" ON public.orders_archive FOR SELECT
USING (
EXISTS (
SELECT 1 FROM public.user_roles
WHERE user_roles.user_id = auth.uid()
AND user_roles.role = 'admin'
)
);
DROP POLICY IF EXISTS "Admins can delete archived orders" ON public.orders_archive;
CREATE POLICY "Admins can delete archived orders" ON public.orders_archive FOR DELETE
USING (
EXISTS (
SELECT 1 FROM public.user_roles
WHERE user_roles.user_id = auth.uid()
AND user_roles.role = 'admin'
)
);
CREATE OR REPLACE FUNCTION public.auto_update_cancelled_to_refund_review()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
UPDATE public.orders
SET
status = 'refund_review',
updated_at = NOW()
WHERE status = 'cancelled'
AND created_at < NOW() - INTERVAL '1 minute';
END;
$$;
CREATE TABLE IF NOT EXISTS public.customer_inquiries_archive (
id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
original_id UUID NOT NULL,
name TEXT NOT NULL,
email TEXT NOT NULL,
subject TEXT NOT NULL,
message TEXT NOT NULL,
is_read BOOLEAN DEFAULT false,
status TEXT DEFAULT 'pending',
user_id UUID,
original_created_at TIMESTAMP WITH TIME ZONE,
original_updated_at TIMESTAMP WITH TIME ZONE,
archived_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
archived_by UUID
);
ALTER TABLE public.customer_inquiries_archive ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can view archived inquiries" ON public.customer_inquiries_archive;
CREATE POLICY "Admins can view archived inquiries" ON public.customer_inquiries_archive
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can archive inquiries" ON public.customer_inquiries_archive;
CREATE POLICY "Admins can archive inquiries" ON public.customer_inquiries_archive
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can delete archived inquiries" ON public.customer_inquiries_archive;
CREATE POLICY "Admins can delete archived inquiries" ON public.customer_inquiries_archive
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));
CREATE TABLE IF NOT EXISTS public.inquiry_email_log (
id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
inquiry_id UUID,
customer_email TEXT NOT NULL,
template_type TEXT,
subject TEXT,
sent_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
sent_by UUID
);
ALTER TABLE public.inquiry_email_log ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can view email logs" ON public.inquiry_email_log;
CREATE POLICY "Admins can view email logs" ON public.inquiry_email_log
FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can insert email logs" ON public.inquiry_email_log;
CREATE POLICY "Admins can insert email logs" ON public.inquiry_email_log
FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE INDEX IF NOT EXISTS idx_inquiry_email_log_email ON public.inquiry_email_log(customer_email);
CREATE INDEX IF NOT EXISTS idx_inquiry_email_log_inquiry ON public.inquiry_email_log(inquiry_id);
CREATE TABLE IF NOT EXISTS public.profiles (
id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
email TEXT,
full_name TEXT,
avatar_url TEXT,
created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
PRIMARY KEY (id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');
EXCEPTION WHEN duplicate_object THEN null; END $$;
CREATE TABLE IF NOT EXISTS public.user_roles (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
role public.app_role NOT NULL,
created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
UNIQUE(user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
SELECT EXISTS (
SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
)
$$;
DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
CREATE POLICY "Users can view their own roles" ON public.user_roles FOR SELECT
TO authenticated
USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Admins can view all roles" ON public.user_roles;
CREATE POLICY "Admins can view all roles" ON public.user_roles FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));
CREATE OR REPLACE FUNCTION public.assign_default_role(p_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
v_email TEXT;
v_confirmed TIMESTAMPTZ;
BEGIN
SELECT email, email_confirmed_at INTO v_email, v_confirmed
FROM auth.users WHERE id = p_user_id;
IF v_email IS NULL THEN RETURN; END IF;
IF lower(v_email) IN ('ayubkhanzsa@gmail.com') AND v_confirmed IS NOT NULL THEN
INSERT INTO public.user_roles (user_id, role) VALUES (p_user_id, 'admin')
ON CONFLICT (user_id, role) DO NOTHING;
END IF;
INSERT INTO public.user_roles (user_id, role) VALUES (p_user_id, 'user')
ON CONFLICT (user_id, role) DO NOTHING;
END;
$$;
CREATE OR REPLACE FUNCTION public.handle_new_user_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
PERFORM public.assign_default_role(NEW.id);
RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS on_auth_user_created_assign_role ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_created_assign_role ON auth.users;
CREATE TRIGGER on_auth_user_created_assign_role AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_role();
DROP TRIGGER IF EXISTS on_auth_user_confirmed_assign_role ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_confirmed_assign_role ON auth.users;
CREATE TRIGGER on_auth_user_confirmed_assign_role AFTER UPDATE OF email_confirmed_at ON auth.users
FOR EACH ROW
WHEN (OLD.email_confirmed_at IS NULL AND NEW.email_confirmed_at IS NOT NULL)
EXECUTE FUNCTION public.handle_new_user_role();
CREATE OR REPLACE FUNCTION public.check_auth_rate_limit(p_email TEXT)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT false $$;
CREATE OR REPLACE FUNCTION public.increment_auth_attempts(p_email TEXT)
RETURNS VOID LANGUAGE SQL SECURITY DEFINER SET search_path = public AS $$ SELECT NULL::void $$;
CREATE OR REPLACE FUNCTION public.reset_auth_attempts(p_user_id UUID)
RETURNS VOID LANGUAGE SQL SECURITY DEFINER SET search_path = public AS $$ SELECT NULL::void $$;
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::public.app_role FROM auth.users
WHERE lower(email) = 'ayubkhanzsa@gmail.com' AND email_confirmed_at IS NOT NULL
ON CONFLICT (user_id, role) DO NOTHING;
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'user'::public.app_role FROM auth.users
ON CONFLICT (user_id, role) DO NOTHING;
CREATE TABLE IF NOT EXISTS public.payment_method_settings (
id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
method_key TEXT NOT NULL UNIQUE,
display_name TEXT NOT NULL,
description TEXT,
enabled BOOLEAN NOT NULL DEFAULT true,
sort_order INTEGER NOT NULL DEFAULT 0,
created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.payment_method_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.payment_method_settings TO authenticated;
GRANT ALL ON public.payment_method_settings TO service_role;
ALTER TABLE public.payment_method_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view payment methods" ON public.payment_method_settings;
CREATE POLICY "Anyone can view payment methods" ON public.payment_method_settings FOR SELECT
USING (true);
DROP POLICY IF EXISTS "Admins can insert payment methods" ON public.payment_method_settings;
CREATE POLICY "Admins can insert payment methods" ON public.payment_method_settings FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can update payment methods" ON public.payment_method_settings;
CREATE POLICY "Admins can update payment methods" ON public.payment_method_settings FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can delete payment methods" ON public.payment_method_settings;
CREATE POLICY "Admins can delete payment methods" ON public.payment_method_settings FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));
CREATE OR REPLACE FUNCTION public.pms_touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
DROP TRIGGER IF EXISTS trg_pms_updated_at ON public.payment_method_settings;
DROP TRIGGER IF EXISTS trg_pms_updated_at ON public.payment_method_settings;
CREATE TRIGGER trg_pms_updated_at BEFORE UPDATE ON public.payment_method_settings
FOR EACH ROW EXECUTE FUNCTION public.pms_touch_updated_at();
INSERT INTO public.payment_method_settings (method_key, display_name, description, enabled, sort_order) VALUES
('jazzcash',      'JazzCash',           'JazzCash mobile wallet',                 true, 10),
('easypaisa',     'EasyPaisa',          'EasyPaisa mobile wallet',                true, 20),
('stripe_card',   'Credit / Debit Card','Stripe card payments (Visa/Mastercard)', true, 30),
('paypro',        'PayPro',             'PayPro gateway',                         true, 40),
('xpay',          'XPay',               'XPay gateway',                           true, 50),
('binance',       'Binance / Crypto',   'Binance Pay & crypto deposits',          true, 60),
('bank_transfer', 'Bank Transfer',      'Direct bank transfer',                   true, 70),
('gopayfast',     'GoPayFast',          'GoPayFast gateway',                      true, 80)
ON CONFLICT (method_key) DO NOTHING;
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS user_id UUID,
ADD COLUMN IF NOT EXISTS phone TEXT,
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active',
ADD COLUMN IF NOT EXISTS blocked_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS total_orders INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_spent NUMERIC DEFAULT 0;
UPDATE public.profiles SET user_id = id WHERE user_id IS NULL;
ALTER TABLE public.profiles ALTER COLUMN user_id SET DEFAULT auth.uid();
CREATE UNIQUE INDEX IF NOT EXISTS profiles_user_id_key ON public.profiles(user_id);
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id OR auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id OR auth.uid() = user_id OR public.has_role(auth.uid(), 'admin')) WITH CHECK (auth.uid() = id OR auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id OR auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE TABLE IF NOT EXISTS public.uc_packages (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
name TEXT NOT NULL,
amount INTEGER,
uc_amount INTEGER NOT NULL DEFAULT 0,
price NUMERIC NOT NULL DEFAULT 0,
discount_percentage INTEGER DEFAULT 0,
popular BOOLEAN DEFAULT false,
currency_code TEXT DEFAULT 'PKR',
product_type TEXT,
is_active BOOLEAN DEFAULT true,
sort_order INTEGER DEFAULT 0,
created_at TIMESTAMPTZ DEFAULT now(),
updated_at TIMESTAMPTZ DEFAULT now()
);
GRANT SELECT ON public.uc_packages TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.uc_packages TO authenticated;
GRANT ALL ON public.uc_packages TO service_role;
ALTER TABLE public.uc_packages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "UC packages viewable by all" ON public.uc_packages;
CREATE POLICY "UC packages viewable by all" ON public.uc_packages FOR SELECT TO public USING (true);
DROP POLICY IF EXISTS "UC packages manageable by admins" ON public.uc_packages;
CREATE POLICY "UC packages manageable by admins" ON public.uc_packages FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TABLE IF NOT EXISTS public.orders (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
user_id UUID NOT NULL,
package_id UUID,
player_id TEXT,
username TEXT,
status TEXT DEFAULT 'pending',
price NUMERIC,
payment_method TEXT,
payment_screenshot_url TEXT,
transaction_id TEXT,
email_sent_at TIMESTAMPTZ,
currency_code TEXT DEFAULT 'PKR',
product_type TEXT,
product_name TEXT,
product_code TEXT,
product_amount TEXT,
pkr_amount NUMERIC,
exchange_rate NUMERIC,
refund_reason TEXT,
refund_status TEXT,
created_at TIMESTAMPTZ DEFAULT now(),
updated_at TIMESTAMPTZ DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own orders and admins all orders" ON public.orders;
CREATE POLICY "Users can view own orders and admins all orders" ON public.orders FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Users can create orders" ON public.orders;
CREATE POLICY "Users can create orders" ON public.orders FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Users can update own orders and admins all orders" ON public.orders;
CREATE POLICY "Users can update own orders and admins all orders" ON public.orders FOR UPDATE TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin')) WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can delete orders" ON public.orders;
CREATE POLICY "Admins can delete orders" ON public.orders FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE TABLE IF NOT EXISTS public.orders_archive (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
original_id UUID NOT NULL,
user_id UUID NOT NULL,
package_id UUID,
price NUMERIC,
status TEXT,
payment_method TEXT,
transaction_id TEXT,
player_id TEXT,
username TEXT,
currency_code TEXT,
email_sent_at TIMESTAMPTZ,
product_type TEXT,
product_name TEXT,
product_code TEXT,
product_amount TEXT,
pkr_amount NUMERIC,
exchange_rate NUMERIC,
payment_screenshot_url TEXT,
original_created_at TIMESTAMPTZ,
original_updated_at TIMESTAMPTZ,
archived_at TIMESTAMPTZ NOT NULL DEFAULT now(),
archived_reason TEXT
);
GRANT SELECT, INSERT, DELETE ON public.orders_archive TO authenticated;
GRANT ALL ON public.orders_archive TO service_role;
ALTER TABLE public.orders_archive ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can manage archived orders" ON public.orders_archive;
CREATE POLICY "Admins can manage archived orders" ON public.orders_archive FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TABLE IF NOT EXISTS public.chat_history (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
user_id UUID NOT NULL,
messages JSONB NOT NULL DEFAULT '[]'::jsonb,
created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.chat_history TO authenticated;
GRANT ALL ON public.chat_history TO service_role;
ALTER TABLE public.chat_history ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage own chat history" ON public.chat_history;
CREATE POLICY "Users can manage own chat history" ON public.chat_history FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TABLE IF NOT EXISTS public.customer_inquiries (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
name TEXT NOT NULL,
email TEXT NOT NULL,
subject TEXT NOT NULL,
message TEXT NOT NULL,
user_id UUID,
is_read BOOLEAN DEFAULT false,
status TEXT DEFAULT 'pending',
created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customer_inquiries TO authenticated;
GRANT INSERT ON public.customer_inquiries TO anon;
GRANT ALL ON public.customer_inquiries TO service_role;
ALTER TABLE public.customer_inquiries ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can submit inquiries" ON public.customer_inquiries;
CREATE POLICY "Users can submit inquiries" ON public.customer_inquiries FOR INSERT TO public WITH CHECK (user_id IS NULL OR auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Users can view own inquiries and admins all inquiries" ON public.customer_inquiries;
CREATE POLICY "Users can view own inquiries and admins all inquiries" ON public.customer_inquiries FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can update inquiries" ON public.customer_inquiries;
CREATE POLICY "Admins can update inquiries" ON public.customer_inquiries FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can delete inquiries" ON public.customer_inquiries;
CREATE POLICY "Admins can delete inquiries" ON public.customer_inquiries FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE TABLE IF NOT EXISTS public.customer_inquiries_archive (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
original_id UUID NOT NULL,
name TEXT NOT NULL,
email TEXT NOT NULL,
subject TEXT NOT NULL,
message TEXT NOT NULL,
is_read BOOLEAN DEFAULT false,
status TEXT DEFAULT 'pending',
user_id UUID,
original_created_at TIMESTAMPTZ,
original_updated_at TIMESTAMPTZ,
archived_at TIMESTAMPTZ DEFAULT now(),
archived_by UUID
);
GRANT SELECT, INSERT, DELETE ON public.customer_inquiries_archive TO authenticated;
GRANT ALL ON public.customer_inquiries_archive TO service_role;
ALTER TABLE public.customer_inquiries_archive ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can manage archived inquiries" ON public.customer_inquiries_archive;
CREATE POLICY "Admins can manage archived inquiries" ON public.customer_inquiries_archive FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TABLE IF NOT EXISTS public.admin_notification_history (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
event_type TEXT NOT NULL,
title TEXT NOT NULL,
body TEXT NOT NULL,
order_id TEXT,
package_name TEXT,
price NUMERIC,
player_id TEXT,
sent_to_count INTEGER DEFAULT 0,
total_admins INTEGER DEFAULT 0,
currency_code TEXT,
created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.admin_notification_history TO authenticated;
GRANT ALL ON public.admin_notification_history TO service_role;
ALTER TABLE public.admin_notification_history ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can view admin notification history" ON public.admin_notification_history;
CREATE POLICY "Admins can view admin notification history" ON public.admin_notification_history FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admin notification history can be inserted" ON public.admin_notification_history;
CREATE POLICY "Admin notification history can be inserted" ON public.admin_notification_history FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TABLE IF NOT EXISTS public.notifications (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
title TEXT NOT NULL,
body TEXT,
message TEXT,
type TEXT DEFAULT 'info',
data JSONB DEFAULT '{}'::jsonb,
read BOOLEAN DEFAULT false,
is_read BOOLEAN DEFAULT false,
created_at TIMESTAMPTZ DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can manage notifications" ON public.notifications;
CREATE POLICY "Admins can manage notifications" ON public.notifications FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TABLE IF NOT EXISTS public.user_notifications (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
user_id UUID NOT NULL,
notification_id UUID,
title TEXT,
body TEXT,
message TEXT,
type TEXT DEFAULT 'info',
data JSONB DEFAULT '{}'::jsonb,
read BOOLEAN DEFAULT false,
is_read BOOLEAN DEFAULT false,
created_at TIMESTAMPTZ DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_notifications TO authenticated;
GRANT ALL ON public.user_notifications TO service_role;
ALTER TABLE public.user_notifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage own notifications" ON public.user_notifications;
CREATE POLICY "Users can manage own notifications" ON public.user_notifications FOR ALL TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin')) WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
user_id UUID NOT NULL,
endpoint TEXT NOT NULL,
p256dh TEXT,
auth TEXT,
user_agent TEXT,
is_active BOOLEAN DEFAULT true,
created_at TIMESTAMPTZ DEFAULT now(),
updated_at TIMESTAMPTZ DEFAULT now(),
UNIQUE(user_id, endpoint)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.push_subscriptions TO authenticated;
GRANT ALL ON public.push_subscriptions TO service_role;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage own push subscriptions" ON public.push_subscriptions;
CREATE POLICY "Users can manage own push subscriptions" ON public.push_subscriptions FOR ALL TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin')) WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE TABLE IF NOT EXISTS public.analytics (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
ip_address TEXT,
date DATE DEFAULT CURRENT_DATE,
visitors INTEGER DEFAULT 0,
page_views INTEGER DEFAULT 0,
session_id TEXT,
user_id UUID,
path TEXT,
user_agent TEXT,
visit_time TIMESTAMPTZ DEFAULT now(),
created_at TIMESTAMPTZ DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.analytics TO anon, authenticated;
GRANT ALL ON public.analytics TO service_role;
ALTER TABLE public.analytics ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Analytics insertable by all and viewable by admins" ON public.analytics FOR ALL TO public USING (true) WITH CHECK (true);
CREATE TABLE IF NOT EXISTS public.page_views (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
path TEXT NOT NULL,
user_agent TEXT,
ip_address TEXT,
session_id TEXT,
user_id UUID,
referrer TEXT,
created_at TIMESTAMPTZ DEFAULT now()
);
GRANT SELECT, INSERT ON public.page_views TO anon, authenticated;
GRANT ALL ON public.page_views TO service_role;
ALTER TABLE public.page_views ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Page views insertable by all" ON public.page_views;
CREATE POLICY "Page views insertable by all" ON public.page_views FOR INSERT TO public WITH CHECK (true);
DROP POLICY IF EXISTS "Admins can view page views" ON public.page_views;
CREATE POLICY "Admins can view page views" ON public.page_views FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE TABLE IF NOT EXISTS public.live_users (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
session_id TEXT NOT NULL,
user_id UUID,
path TEXT,
user_agent TEXT,
ip_address TEXT,
is_active BOOLEAN DEFAULT true,
last_seen TIMESTAMPTZ DEFAULT now(),
created_at TIMESTAMPTZ DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.live_users TO anon, authenticated;
GRANT ALL ON public.live_users TO service_role;
ALTER TABLE public.live_users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Live users accessible" ON public.live_users FOR ALL TO public USING (true) WITH CHECK (true);
CREATE TABLE IF NOT EXISTS public.site_banners (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
page_name TEXT NOT NULL,
banner_key TEXT,
title TEXT,
subtitle TEXT,
image_url TEXT,
desktop_image_url TEXT,
mobile_image_url TEXT,
link_url TEXT,
is_active BOOLEAN DEFAULT true,
sort_order INTEGER DEFAULT 0,
created_at TIMESTAMPTZ DEFAULT now(),
updated_at TIMESTAMPTZ DEFAULT now()
);
GRANT SELECT ON public.site_banners TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.site_banners TO authenticated;
GRANT ALL ON public.site_banners TO service_role;
ALTER TABLE public.site_banners ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Site banners viewable by all" ON public.site_banners;
CREATE POLICY "Site banners viewable by all" ON public.site_banners FOR SELECT TO public USING (true);
DROP POLICY IF EXISTS "Site banners manageable by admins" ON public.site_banners;
CREATE POLICY "Site banners manageable by admins" ON public.site_banners FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TABLE IF NOT EXISTS public.site_assets (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
asset_key TEXT UNIQUE,
name TEXT,
file_name TEXT,
file_url TEXT,
url TEXT,
type TEXT,
mime_type TEXT,
size INTEGER,
is_active BOOLEAN DEFAULT true,
created_at TIMESTAMPTZ DEFAULT now(),
updated_at TIMESTAMPTZ DEFAULT now()
);
GRANT SELECT ON public.site_assets TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.site_assets TO authenticated;
GRANT ALL ON public.site_assets TO service_role;
ALTER TABLE public.site_assets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Site assets viewable by all" ON public.site_assets;
CREATE POLICY "Site assets viewable by all" ON public.site_assets FOR SELECT TO public USING (true);
DROP POLICY IF EXISTS "Site assets manageable by admins" ON public.site_assets;
CREATE POLICY "Site assets manageable by admins" ON public.site_assets FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TABLE IF NOT EXISTS public.content_blocks (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
page_name TEXT NOT NULL,
block_key TEXT NOT NULL,
title TEXT,
content TEXT,
image_url TEXT,
data JSONB DEFAULT '{}'::jsonb,
is_active BOOLEAN DEFAULT true,
sort_order INTEGER DEFAULT 0,
created_at TIMESTAMPTZ DEFAULT now(),
updated_at TIMESTAMPTZ DEFAULT now(),
UNIQUE(page_name, block_key)
);
GRANT SELECT ON public.content_blocks TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.content_blocks TO authenticated;
GRANT ALL ON public.content_blocks TO service_role;
ALTER TABLE public.content_blocks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Content blocks viewable by all" ON public.content_blocks;
CREATE POLICY "Content blocks viewable by all" ON public.content_blocks FOR SELECT TO public USING (true);
DROP POLICY IF EXISTS "Content blocks manageable by admins" ON public.content_blocks;
CREATE POLICY "Content blocks manageable by admins" ON public.content_blocks FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TABLE IF NOT EXISTS public.pubg_uc_page_content (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
page_name TEXT NOT NULL,
content_key TEXT NOT NULL,
title TEXT,
subtitle TEXT,
image_url TEXT,
desktop_banner_url TEXT,
mobile_banner_url TEXT,
characters_image_url TEXT,
data JSONB DEFAULT '{}'::jsonb,
is_active BOOLEAN DEFAULT true,
created_at TIMESTAMPTZ DEFAULT now(),
updated_at TIMESTAMPTZ DEFAULT now(),
UNIQUE(page_name, content_key)
);
GRANT SELECT ON public.pubg_uc_page_content TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.pubg_uc_page_content TO authenticated;
GRANT ALL ON public.pubg_uc_page_content TO service_role;
ALTER TABLE public.pubg_uc_page_content ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "PUBG UC page content viewable by all" ON public.pubg_uc_page_content;
CREATE POLICY "PUBG UC page content viewable by all" ON public.pubg_uc_page_content FOR SELECT TO public USING (true);
DROP POLICY IF EXISTS "PUBG UC page content manageable by admins" ON public.pubg_uc_page_content;
CREATE POLICY "PUBG UC page content manageable by admins" ON public.pubg_uc_page_content FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TABLE IF NOT EXISTS public.blogs (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
title TEXT NOT NULL,
slug TEXT UNIQUE NOT NULL,
excerpt TEXT,
content TEXT,
author TEXT,
published BOOLEAN DEFAULT false,
tags TEXT[] DEFAULT '{}',
meta_title TEXT,
meta_description TEXT,
featured_image_url TEXT,
created_at TIMESTAMPTZ DEFAULT now(),
updated_at TIMESTAMPTZ DEFAULT now()
);
GRANT SELECT ON public.blogs TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.blogs TO authenticated;
GRANT ALL ON public.blogs TO service_role;
ALTER TABLE public.blogs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Published blogs viewable by all" ON public.blogs;
CREATE POLICY "Published blogs viewable by all" ON public.blogs FOR SELECT TO public USING (published = true OR public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Blogs manageable by admins" ON public.blogs;
CREATE POLICY "Blogs manageable by admins" ON public.blogs FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TABLE IF NOT EXISTS public.page_meta (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
page_id TEXT UNIQUE,
page_name TEXT,
title TEXT,
path TEXT,
description TEXT,
keywords TEXT,
canonical_url TEXT,
og_image_url TEXT,
created_at TIMESTAMPTZ DEFAULT now(),
updated_at TIMESTAMPTZ DEFAULT now()
);
GRANT SELECT ON public.page_meta TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.page_meta TO authenticated;
GRANT ALL ON public.page_meta TO service_role;
ALTER TABLE public.page_meta ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Page meta viewable by all" ON public.page_meta;
CREATE POLICY "Page meta viewable by all" ON public.page_meta FOR SELECT TO public USING (true);
DROP POLICY IF EXISTS "Page meta manageable by admins" ON public.page_meta;
CREATE POLICY "Page meta manageable by admins" ON public.page_meta FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TABLE IF NOT EXISTS public.pubg_accounts (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
title TEXT NOT NULL,
description TEXT,
price NUMERIC NOT NULL DEFAULT 0,
video_url TEXT,
thumbnail_url TEXT,
video_duration INTEGER,
status TEXT DEFAULT 'available',
is_active BOOLEAN DEFAULT true,
created_at TIMESTAMPTZ DEFAULT now(),
updated_at TIMESTAMPTZ DEFAULT now()
);
GRANT SELECT ON public.pubg_accounts TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.pubg_accounts TO authenticated;
GRANT ALL ON public.pubg_accounts TO service_role;
ALTER TABLE public.pubg_accounts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "PUBG accounts viewable by all" ON public.pubg_accounts;
CREATE POLICY "PUBG accounts viewable by all" ON public.pubg_accounts FOR SELECT TO public USING (true);
DROP POLICY IF EXISTS "PUBG accounts manageable by admins" ON public.pubg_accounts;
CREATE POLICY "PUBG accounts manageable by admins" ON public.pubg_accounts FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TABLE IF NOT EXISTS public.pubg_account_credentials (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
account_id UUID,
email TEXT NOT NULL,
password TEXT NOT NULL,
created_at TIMESTAMPTZ DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pubg_account_credentials TO authenticated;
GRANT ALL ON public.pubg_account_credentials TO service_role;
ALTER TABLE public.pubg_account_credentials ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "PUBG credentials manageable by admins" ON public.pubg_account_credentials;
CREATE POLICY "PUBG credentials manageable by admins" ON public.pubg_account_credentials FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TABLE IF NOT EXISTS public.payment_credentials (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
method_key TEXT NOT NULL,
name TEXT,
account_title TEXT,
account_number TEXT,
instructions TEXT,
is_active BOOLEAN DEFAULT true,
created_at TIMESTAMPTZ DEFAULT now(),
updated_at TIMESTAMPTZ DEFAULT now()
);
GRANT SELECT ON public.payment_credentials TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.payment_credentials TO authenticated;
GRANT ALL ON public.payment_credentials TO service_role;
ALTER TABLE public.payment_credentials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Payment credentials viewable by all" ON public.payment_credentials FOR SELECT TO public USING (is_active = true OR public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Payment credentials manageable by admins" ON public.payment_credentials;
CREATE POLICY "Payment credentials manageable by admins" ON public.payment_credentials FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TABLE IF NOT EXISTS public.saved_cards (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
user_id UUID NOT NULL,
card_holder TEXT,
last_four TEXT,
card_brand TEXT,
expiry_month TEXT,
expiry_year TEXT,
token TEXT,
is_default BOOLEAN DEFAULT false,
created_at TIMESTAMPTZ DEFAULT now(),
updated_at TIMESTAMPTZ DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.saved_cards TO authenticated;
GRANT ALL ON public.saved_cards TO service_role;
ALTER TABLE public.saved_cards ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage own saved cards" ON public.saved_cards;
CREATE POLICY "Users can manage own saved cards" ON public.saved_cards FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TABLE IF NOT EXISTS public.redeem_codes (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
code TEXT UNIQUE NOT NULL,
user_id UUID,
order_id UUID,
status TEXT DEFAULT 'available',
used_at TIMESTAMPTZ,
created_at TIMESTAMPTZ DEFAULT now(),
updated_at TIMESTAMPTZ DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.redeem_codes TO authenticated;
GRANT ALL ON public.redeem_codes TO service_role;
ALTER TABLE public.redeem_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Redeem codes manageable by admins and usable by users" ON public.redeem_codes FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin') OR auth.uid() = user_id OR user_id IS NULL) WITH CHECK (public.has_role(auth.uid(), 'admin') OR auth.uid() = user_id OR user_id IS NULL);
CREATE TABLE IF NOT EXISTS public.game_profiles (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
user_id UUID NOT NULL,
game TEXT NOT NULL,
player_id TEXT,
username TEXT,
server TEXT,
region TEXT,
created_at TIMESTAMPTZ DEFAULT now(),
updated_at TIMESTAMPTZ DEFAULT now(),
UNIQUE(user_id, game)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.game_profiles TO authenticated;
GRANT ALL ON public.game_profiles TO service_role;
ALTER TABLE public.game_profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage own game profiles" ON public.game_profiles;
CREATE POLICY "Users can manage own game profiles" ON public.game_profiles FOR ALL TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin')) WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE TABLE IF NOT EXISTS public.inquiry_email_log (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
inquiry_id UUID,
recipient_email TEXT,
subject TEXT,
body TEXT,
status TEXT DEFAULT 'sent',
sent_at TIMESTAMPTZ DEFAULT now(),
created_at TIMESTAMPTZ DEFAULT now()
);
GRANT SELECT, INSERT ON public.inquiry_email_log TO authenticated;
GRANT ALL ON public.inquiry_email_log TO service_role;
ALTER TABLE public.inquiry_email_log ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can manage inquiry email log" ON public.inquiry_email_log;
CREATE POLICY "Admins can manage inquiry email log" ON public.inquiry_email_log FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE OR REPLACE FUNCTION public.log_admin_action(p_admin_id UUID, p_action_type TEXT, p_target_id TEXT DEFAULT NULL, p_details JSONB DEFAULT '{}'::jsonb)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$ SELECT NULL::void $$;
CREATE OR REPLACE FUNCTION public.grant_role_by_email(p_email TEXT, p_role public.app_role)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_user_id UUID;
BEGIN
IF NOT public.has_role(auth.uid(), 'admin') THEN
RETURN false;
END IF;
SELECT id INTO v_user_id FROM auth.users WHERE lower(email) = lower(p_email) LIMIT 1;
IF v_user_id IS NULL THEN RETURN false; END IF;
INSERT INTO public.user_roles(user_id, role) VALUES (v_user_id, p_role) ON CONFLICT (user_id, role) DO NOTHING;
RETURN true;
END;
$$;
CREATE OR REPLACE FUNCTION public.revoke_role_by_email(p_email TEXT, p_role public.app_role)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_user_id UUID;
BEGIN
IF NOT public.has_role(auth.uid(), 'admin') THEN
RETURN false;
END IF;
SELECT id INTO v_user_id FROM auth.users WHERE lower(email) = lower(p_email) LIMIT 1;
IF v_user_id IS NULL THEN RETURN false; END IF;
DELETE FROM public.user_roles WHERE user_id = v_user_id AND role = p_role;
RETURN true;
END;
$$;
CREATE OR REPLACE FUNCTION public.submit_redeem_code(p_code TEXT, p_user_id UUID DEFAULT auth.uid())
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_code public.redeem_codes;
BEGIN
SELECT * INTO v_code FROM public.redeem_codes WHERE code = p_code LIMIT 1;
IF v_code.id IS NULL THEN
RETURN jsonb_build_object('success', false, 'message', 'Invalid code');
END IF;
IF v_code.status <> 'available' THEN
RETURN jsonb_build_object('success', false, 'message', 'Code already used');
END IF;
UPDATE public.redeem_codes SET status = 'used', user_id = p_user_id, used_at = now(), updated_at = now() WHERE id = v_code.id;
RETURN jsonb_build_object('success', true, 'message', 'Code redeemed');
END;
$$;
ALTER TABLE public.site_banners
ADD COLUMN IF NOT EXISTS description TEXT,
ADD COLUMN IF NOT EXISTS device_type TEXT,
ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS position_x NUMERIC DEFAULT 0,
ADD COLUMN IF NOT EXISTS position_y NUMERIC DEFAULT 0,
ADD COLUMN IF NOT EXISTS zoom_level NUMERIC DEFAULT 100,
ADD COLUMN IF NOT EXISTS light_intensity NUMERIC DEFAULT 45,
ADD COLUMN IF NOT EXISTS light_color TEXT DEFAULT '#003C78',
ADD COLUMN IF NOT EXISTS light_spread NUMERIC DEFAULT 70,
ADD COLUMN IF NOT EXISTS light_enabled BOOLEAN DEFAULT true;
UPDATE public.site_banners
SET display_order = COALESCE(display_order, sort_order, 0)
WHERE display_order IS NULL;
ALTER TABLE public.inquiry_email_log
ADD COLUMN IF NOT EXISTS customer_email TEXT,
ADD COLUMN IF NOT EXISTS template_type TEXT,
ADD COLUMN IF NOT EXISTS sent_by UUID;
ALTER TABLE public.redeem_codes
ADD COLUMN IF NOT EXISTS player_id TEXT,
ADD COLUMN IF NOT EXISTS username TEXT,
ADD COLUMN IF NOT EXISTS redeem_code TEXT,
ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS reviewed_by UUID,
ADD COLUMN IF NOT EXISTS notes TEXT;
UPDATE public.redeem_codes SET redeem_code = code WHERE redeem_code IS NULL AND code IS NOT NULL;
ALTER TABLE public.redeem_codes ALTER COLUMN code DROP NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS redeem_codes_redeem_code_key ON public.redeem_codes(redeem_code) WHERE redeem_code IS NOT NULL;
ALTER TABLE public.notifications
ADD COLUMN IF NOT EXISTS sent_at TIMESTAMPTZ DEFAULT now(),
ADD COLUMN IF NOT EXISTS icon_url TEXT,
ADD COLUMN IF NOT EXISTS action_url TEXT;
UPDATE public.notifications SET sent_at = COALESCE(sent_at, created_at, now()) WHERE sent_at IS NULL;
ALTER TABLE public.user_notifications
ADD COLUMN IF NOT EXISTS read_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS delivered BOOLEAN DEFAULT true;
DO $$
BEGIN
IF NOT EXISTS (
SELECT 1 FROM information_schema.table_constraints
WHERE table_schema = 'public'
AND table_name = 'user_notifications'
AND constraint_name = 'user_notifications_notification_id_fkey'
) THEN
ALTER TABLE public.user_notifications
ADD CONSTRAINT user_notifications_notification_id_fkey
FOREIGN KEY (notification_id) REFERENCES public.notifications(id) ON DELETE CASCADE;
END IF;
END $$;
ALTER TABLE public.pubg_accounts
ADD COLUMN IF NOT EXISTS discount NUMERIC DEFAULT 0;
DROP FUNCTION IF EXISTS public.grant_role_by_email(text, public.app_role);
DROP FUNCTION IF EXISTS public.grant_role_by_email(text, text);
CREATE OR REPLACE FUNCTION public.grant_role_by_email(user_email TEXT, target_role public.app_role)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_user_id UUID;
BEGIN
IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN
RETURN jsonb_build_object('success', false, 'message', 'Admin access required');
END IF;
SELECT id INTO v_user_id FROM auth.users WHERE lower(email) = lower(user_email) LIMIT 1;
IF v_user_id IS NULL THEN
SELECT id INTO v_user_id FROM public.profiles WHERE lower(email) = lower(user_email) LIMIT 1;
END IF;
IF v_user_id IS NULL THEN
RETURN jsonb_build_object('success', false, 'message', 'User not found');
END IF;
INSERT INTO public.user_roles(user_id, role) VALUES (v_user_id, target_role)
ON CONFLICT (user_id, role) DO NOTHING;
RETURN jsonb_build_object('success', true, 'message', 'Role granted successfully');
END;
$$;
DROP FUNCTION IF EXISTS public.revoke_role_by_email(text, public.app_role);
DROP FUNCTION IF EXISTS public.revoke_role_by_email(text, text);
CREATE OR REPLACE FUNCTION public.revoke_role_by_email(user_email TEXT, target_role public.app_role)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_user_id UUID;
BEGIN
IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN
RETURN jsonb_build_object('success', false, 'message', 'Admin access required');
END IF;
SELECT id INTO v_user_id FROM auth.users WHERE lower(email) = lower(user_email) LIMIT 1;
IF v_user_id IS NULL THEN
SELECT id INTO v_user_id FROM public.profiles WHERE lower(email) = lower(user_email) LIMIT 1;
END IF;
IF v_user_id IS NULL THEN
RETURN jsonb_build_object('success', false, 'message', 'User not found');
END IF;
DELETE FROM public.user_roles WHERE user_id = v_user_id AND role = target_role;
RETURN jsonb_build_object('success', true, 'message', 'Role revoked successfully');
END;
$$;
DROP FUNCTION IF EXISTS public.submit_redeem_code(text, uuid);
DROP FUNCTION IF EXISTS public.submit_redeem_code(text, text, text);
CREATE OR REPLACE FUNCTION public.submit_redeem_code(
p_player_id TEXT,
p_redeem_code TEXT,
p_username TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_existing_status TEXT;
BEGIN
SELECT status INTO v_existing_status
FROM public.redeem_codes
WHERE redeem_code = p_redeem_code OR code = p_redeem_code
LIMIT 1;
IF FOUND THEN
RETURN jsonb_build_object('success', false, 'duplicate', true, 'status', COALESCE(v_existing_status, 'pending'));
END IF;
INSERT INTO public.redeem_codes (player_id, redeem_code, code, username, status, user_id)
VALUES (p_player_id, p_redeem_code, p_redeem_code, p_username, 'pending', auth.uid());
RETURN jsonb_build_object('success', true, 'duplicate', false, 'status', 'pending');
EXCEPTION WHEN unique_violation THEN
RETURN jsonb_build_object('success', false, 'duplicate', true, 'status', 'pending');
END;
$$;
GRANT EXECUTE ON FUNCTION public.grant_role_by_email(TEXT, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_role_by_email(TEXT, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_redeem_code(TEXT, TEXT, TEXT) TO anon, authenticated;
DROP POLICY IF EXISTS "Public read site-assets" ON storage.objects;
CREATE POLICY "Public read site-assets" ON storage.objects FOR SELECT USING (bucket_id = 'site-assets');
DROP POLICY IF EXISTS "Public read assets" ON storage.objects;
CREATE POLICY "Public read assets" ON storage.objects FOR SELECT USING (bucket_id = 'assets');
DROP POLICY IF EXISTS "Public read pubg-accounts" ON storage.objects;
CREATE POLICY "Public read pubg-accounts" ON storage.objects FOR SELECT USING (bucket_id = 'pubg-accounts');
DROP POLICY IF EXISTS "Admins upload site-assets" ON storage.objects;
CREATE POLICY "Admins upload site-assets" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'site-assets' AND public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins update site-assets" ON storage.objects;
CREATE POLICY "Admins update site-assets" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'site-assets' AND public.has_role(auth.uid(), 'admin'))
WITH CHECK (bucket_id = 'site-assets' AND public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins delete site-assets" ON storage.objects;
CREATE POLICY "Admins delete site-assets" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'site-assets' AND public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins upload assets" ON storage.objects;
CREATE POLICY "Admins upload assets" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'assets' AND public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins update assets" ON storage.objects;
CREATE POLICY "Admins update assets" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'assets' AND public.has_role(auth.uid(), 'admin'))
WITH CHECK (bucket_id = 'assets' AND public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins delete assets" ON storage.objects;
CREATE POLICY "Admins delete assets" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'assets' AND public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins upload pubg-accounts" ON storage.objects;
CREATE POLICY "Admins upload pubg-accounts" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'pubg-accounts' AND public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins update pubg-accounts" ON storage.objects;
CREATE POLICY "Admins update pubg-accounts" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'pubg-accounts' AND public.has_role(auth.uid(), 'admin'))
WITH CHECK (bucket_id = 'pubg-accounts' AND public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins delete pubg-accounts" ON storage.objects;
CREATE POLICY "Admins delete pubg-accounts" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'pubg-accounts' AND public.has_role(auth.uid(), 'admin'));
CREATE TABLE IF NOT EXISTS public.redeem_codes_archive (
id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
original_id UUID,
player_id TEXT,
username TEXT,
redeem_code TEXT UNIQUE,
status TEXT,
notes TEXT,
created_at TIMESTAMPTZ DEFAULT now(),
updated_at TIMESTAMPTZ DEFAULT now(),
reviewed_at TIMESTAMPTZ,
reviewed_by UUID,
archived_by UUID,
archived_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.redeem_codes_archive TO authenticated;
GRANT ALL ON public.redeem_codes_archive TO service_role;
ALTER TABLE public.redeem_codes_archive ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins manage redeem archive" ON public.redeem_codes_archive;
CREATE POLICY "Admins manage redeem archive" ON public.redeem_codes_archive
FOR ALL
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));
ALTER TABLE public.redeem_codes REPLICA IDENTITY FULL;
DO $$ BEGIN
ALTER PUBLICATION supabase_realtime ADD TABLE public.redeem_codes;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS customer_email TEXT,
ADD COLUMN IF NOT EXISTS customer_name TEXT;
ALTER TABLE public.orders_archive
ADD COLUMN IF NOT EXISTS customer_email TEXT,
ADD COLUMN IF NOT EXISTS customer_name TEXT;
INSERT INTO public.payment_method_settings (method_key, display_name, description, enabled, sort_order)
VALUES ('test_payment', 'Test Payment (Admin Only)', 'Internal test gateway; only visible to admin users on checkout.', true, 999)
ON CONFLICT (method_key) DO NOTHING;
ALTER TABLE public.orders REPLICA IDENTITY FULL;
DO $$
BEGIN
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
EXCEPTION WHEN duplicate_object THEN
NULL;
END $$;
CREATE OR REPLACE FUNCTION public.prevent_customer_order_tampering()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
IF (current_setting('role', true) = 'service_role') OR (auth.uid() IS NOT NULL AND public.has_role(auth.uid(), 'admin')) THEN
RETURN NEW;
END IF;
IF NEW.status IS DISTINCT FROM OLD.status AND lower(NEW.status) IN ('completed', 'paid', 'succeeded', 'processing') THEN
RAISE EXCEPTION 'Only payment gateways and admins can mark orders as completed or processing';
END IF;
IF NEW.price IS DISTINCT FROM OLD.price
OR NEW.package_id IS DISTINCT FROM OLD.package_id
OR NEW.pkr_amount IS DISTINCT FROM OLD.pkr_amount
OR NEW.exchange_rate IS DISTINCT FROM OLD.exchange_rate
OR NEW.transaction_id IS DISTINCT FROM OLD.transaction_id THEN
RAISE EXCEPTION 'Order pricing and package details cannot be modified by customer';
END IF;
RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS tr_prevent_customer_order_tampering ON public.orders;
DROP TRIGGER IF EXISTS tr_prevent_customer_order_tampering ON public.orders;
CREATE TRIGGER tr_prevent_customer_order_tampering BEFORE UPDATE ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.prevent_customer_order_tampering();
DROP POLICY IF EXISTS "Analytics insertable by all and viewable by admins" ON public.analytics;
DROP POLICY IF EXISTS "Analytics insertable by all" ON public.analytics;
CREATE POLICY "Analytics insertable by all" ON public.analytics
FOR INSERT
TO anon, authenticated
WITH CHECK (true);
DROP POLICY IF EXISTS "Analytics manageable by admins" ON public.analytics;
CREATE POLICY "Analytics manageable by admins" ON public.analytics
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Live users accessible" ON public.live_users;
DROP POLICY IF EXISTS "Live users insertable by all" ON public.live_users;
CREATE POLICY "Live users insertable by all" ON public.live_users
FOR INSERT
TO anon, authenticated
WITH CHECK (true);
DROP POLICY IF EXISTS "Live users updatable by session" ON public.live_users;
CREATE POLICY "Live users updatable by session" ON public.live_users
FOR UPDATE
TO anon, authenticated
USING (true)
WITH CHECK (true);
DROP POLICY IF EXISTS "Live users viewable and deletable by admins" ON public.live_users;
CREATE POLICY "Live users viewable and deletable by admins" ON public.live_users
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Live users deletable by admins" ON public.live_users;
CREATE POLICY "Live users deletable by admins" ON public.live_users
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Redeem codes manageable by admins and usable by users" ON public.redeem_codes;
DROP POLICY IF EXISTS "Redeem codes manageable by admins" ON public.redeem_codes;
CREATE POLICY "Redeem codes manageable by admins" ON public.redeem_codes
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Users can access own redeem codes" ON public.redeem_codes;
CREATE POLICY "Users can access own redeem codes" ON public.redeem_codes
FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
CREATE OR REPLACE FUNCTION public.delete_old_pending_failed_orders()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
UPDATE public.orders
SET status = 'cancelled', updated_at = NOW()
WHERE status = 'pending'
AND payment_method = 'test_payment';
UPDATE public.orders
SET status = 'refund_review', updated_at = NOW()
WHERE status = 'cancelled'
AND created_at < NOW() - INTERVAL '30 seconds';
INSERT INTO public.orders_archive (
original_id, user_id, package_id, price, status, payment_method,
transaction_id, player_id, currency_code, email_sent_at,
product_type, product_name, product_code, product_amount,
pkr_amount, exchange_rate, payment_screenshot_url,
customer_email, customer_name,
original_created_at, original_updated_at, archived_reason
)
SELECT id, user_id, package_id, price, status, payment_method,
transaction_id, player_id, currency_code, email_sent_at,
product_type, product_name, product_code, product_amount,
pkr_amount, exchange_rate, payment_screenshot_url,
customer_email, customer_name,
created_at, updated_at, 'pending_timeout'
FROM public.orders
WHERE status = 'pending' AND created_at < NOW() - INTERVAL '24 hours';
DELETE FROM public.orders
WHERE status = 'pending' AND created_at < NOW() - INTERVAL '24 hours';
INSERT INTO public.orders_archive (
original_id, user_id, package_id, price, status, payment_method,
transaction_id, player_id, currency_code, email_sent_at,
product_type, product_name, product_code, product_amount,
pkr_amount, exchange_rate, payment_screenshot_url,
customer_email, customer_name,
original_created_at, original_updated_at, archived_reason
)
SELECT id, user_id, package_id, price, status, payment_method,
transaction_id, player_id, currency_code, email_sent_at,
product_type, product_name, product_code, product_amount,
pkr_amount, exchange_rate, payment_screenshot_url,
customer_email, customer_name,
created_at, updated_at, 'failed_timeout'
FROM public.orders
WHERE status = 'failed' AND created_at < NOW() - INTERVAL '24 hours';
DELETE FROM public.orders
WHERE status = 'failed' AND created_at < NOW() - INTERVAL '24 hours';
END;
$function$;
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS gateway_payment_id text,
ADD COLUMN IF NOT EXISTS gateway_order_id text;
CREATE INDEX IF NOT EXISTS idx_orders_gateway_payment_id
ON public.orders (gateway_payment_id)
WHERE gateway_payment_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_orders_gateway_order_id
ON public.orders (gateway_order_id)
WHERE gateway_order_id IS NOT NULL;
CREATE TABLE IF NOT EXISTS public.admin_section_reads (
id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
user_id uuid NOT NULL,
section_key text NOT NULL CHECK (section_key IN ('orders', 'redeem_codes')),
last_viewed_at timestamptz NOT NULL DEFAULT now(),
created_at timestamptz NOT NULL DEFAULT now(),
updated_at timestamptz NOT NULL DEFAULT now(),
UNIQUE (user_id, section_key)
);
GRANT SELECT, INSERT, UPDATE ON public.admin_section_reads TO authenticated;
GRANT ALL ON public.admin_section_reads TO service_role;
ALTER TABLE public.admin_section_reads ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can view own section read state" ON public.admin_section_reads;
CREATE POLICY "Admins can view own section read state" ON public.admin_section_reads
FOR SELECT
TO authenticated
USING (auth.uid() = user_id AND public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can create own section read state" ON public.admin_section_reads;
CREATE POLICY "Admins can create own section read state" ON public.admin_section_reads
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id AND public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can update own section read state" ON public.admin_section_reads;
CREATE POLICY "Admins can update own section read state" ON public.admin_section_reads
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id AND public.has_role(auth.uid(), 'admin'))
WITH CHECK (auth.uid() = user_id AND public.has_role(auth.uid(), 'admin'));
DROP TRIGGER IF EXISTS trg_admin_section_reads_updated_at ON public.admin_section_reads;
CREATE TRIGGER trg_admin_section_reads_updated_at BEFORE UPDATE ON public.admin_section_reads
FOR EACH ROW EXECUTE FUNCTION public.pms_touch_updated_at();
ALTER TABLE public.admin_section_reads
DROP CONSTRAINT IF EXISTS admin_section_reads_section_key_check;
ALTER TABLE public.admin_section_reads
ADD CONSTRAINT admin_section_reads_section_key_check
CHECK (section_key IN ('orders', 'redeem_codes', 'customer_inquiries'));
DROP POLICY IF EXISTS "Payment credentials viewable by all" ON public.payment_credentials;
DROP POLICY IF EXISTS "Only admins can read payment credentials" ON public.payment_credentials;
CREATE POLICY "Only admins can read payment credentials" ON public.payment_credentials FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));
REVOKE ALL ON public.payment_credentials FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payment_credentials TO authenticated;
GRANT ALL ON public.payment_credentials TO service_role;
ALTER FUNCTION public.pms_touch_updated_at() SET search_path = public;
REVOKE EXECUTE ON FUNCTION public.assign_default_role(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.assign_default_role(uuid) TO service_role;
REVOKE EXECUTE ON FUNCTION public.delete_old_pending_failed_orders() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_old_pending_failed_orders() TO service_role;
REVOKE EXECUTE ON FUNCTION public.handle_new_user_role() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_user_role() TO service_role;
REVOKE EXECUTE ON FUNCTION public.prevent_customer_order_tampering() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.prevent_customer_order_tampering() TO service_role;
REVOKE EXECUTE ON FUNCTION public.grant_role_by_email(text, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.grant_role_by_email(text, public.app_role) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.revoke_role_by_email(text, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.revoke_role_by_email(text, public.app_role) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.list_admins() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_admins() TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.list_users_with_admin_status() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_users_with_admin_status() TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.log_admin_action(uuid, text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_admin_action(uuid, text, text, jsonb) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.reset_auth_attempts(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reset_auth_attempts(uuid) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.check_auth_rate_limit(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_auth_rate_limit(text) TO anon, authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.increment_auth_attempts(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_auth_attempts(text) TO anon, authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO anon, authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.submit_redeem_code(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_redeem_code(text, text, text) TO anon, authenticated, service_role;
CREATE OR REPLACE FUNCTION public.list_admins()
RETURNS TABLE(user_id uuid, email text, since timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
SELECT ur.user_id, au.email::text, ur.created_at
FROM public.user_roles ur
LEFT JOIN auth.users au ON au.id = ur.user_id
WHERE ur.role = 'admin'
AND public.has_role(auth.uid(), 'admin')
ORDER BY ur.created_at DESC
$$;
CREATE OR REPLACE FUNCTION public.list_users_with_admin_status()
RETURNS TABLE(user_id uuid, email text, is_admin boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
SELECT au.id, au.email::text, public.has_role(au.id, 'admin')
FROM auth.users au
WHERE public.has_role(auth.uid(), 'admin')
ORDER BY au.created_at DESC
$$;
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS payment_return_token_hash text;
CREATE INDEX IF NOT EXISTS idx_orders_payment_return_token_hash
ON public.orders (payment_return_token_hash)
WHERE payment_return_token_hash IS NOT NULL;
ALTER TABLE public.orders_archive
ADD COLUMN IF NOT EXISTS payment_return_token_hash text;
CREATE TABLE IF NOT EXISTS public.shop_products (
id TEXT PRIMARY KEY,
name TEXT NOT NULL,
short_title TEXT NOT NULL,
price NUMERIC NOT NULL DEFAULT 0,
original_price NUMERIC,
price_prefix TEXT DEFAULT 'From',
image_url TEXT,
category TEXT NOT NULL DEFAULT 'growthgift',
discount TEXT,
badge TEXT,
badge_color TEXT,
sort_order INTEGER NOT NULL DEFAULT 0,
is_active BOOLEAN NOT NULL DEFAULT true,
created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
GRANT SELECT ON public.shop_products TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.shop_products TO authenticated;
GRANT ALL ON public.shop_products TO service_role;
ALTER TABLE public.shop_products ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view active shop products" ON public.shop_products;
CREATE POLICY "Anyone can view active shop products" ON public.shop_products FOR SELECT
USING (is_active = true OR public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can insert shop products" ON public.shop_products;
CREATE POLICY "Admins can insert shop products" ON public.shop_products FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can update shop products" ON public.shop_products;
CREATE POLICY "Admins can update shop products" ON public.shop_products FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can delete shop products" ON public.shop_products;
CREATE POLICY "Admins can delete shop products" ON public.shop_products FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));
DROP TRIGGER IF EXISTS trg_shop_products_updated_at ON public.shop_products;
CREATE TRIGGER trg_shop_products_updated_at BEFORE UPDATE ON public.shop_products
FOR EACH ROW EXECUTE FUNCTION public.pms_touch_updated_at();
ALTER PUBLICATION supabase_realtime ADD TABLE public.shop_products;
ALTER TABLE public.shop_products REPLICA IDENTITY FULL;