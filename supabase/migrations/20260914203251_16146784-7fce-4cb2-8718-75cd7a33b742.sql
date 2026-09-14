ALTER VIEW public.pubg_accounts_public SET (security_invoker = on);

DROP POLICY IF EXISTS "Anyone can submit inquiries" ON public.customer_inquiries;
DROP POLICY IF EXISTS "Users can create their own inquiries" ON public.customer_inquiries;
DROP POLICY IF EXISTS "Admins can view all inquiries" ON public.customer_inquiries;
DROP POLICY IF EXISTS "Users can view their own inquiries" ON public.customer_inquiries;