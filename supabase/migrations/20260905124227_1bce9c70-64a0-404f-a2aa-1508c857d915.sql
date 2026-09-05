ALTER TABLE public.uc_packages ALTER COLUMN amount DROP NOT NULL;
ALTER TABLE public.uc_packages ALTER COLUMN amount SET DEFAULT 0;