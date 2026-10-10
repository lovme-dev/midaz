CREATE TABLE public.crypto_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL,
  user_id uuid NOT NULL,
  gateway_payment_id text NOT NULL UNIQUE,
  gateway_order_id text NOT NULL,
  pay_currency text NOT NULL,
  pay_amount numeric,
  actually_paid numeric,
  pay_address text,
  payin_extra_id text,
  usd_amount numeric NOT NULL,
  user_amount numeric,
  user_currency text,
  status text NOT NULL DEFAULT 'waiting',
  expires_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.crypto_payments TO authenticated;
GRANT ALL ON public.crypto_payments TO service_role;
ALTER TABLE public.crypto_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own crypto payments" ON public.crypto_payments FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Admins view all crypto payments" ON public.crypto_payments FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));
CREATE INDEX idx_crypto_payments_status ON public.crypto_payments(status);
CREATE TRIGGER trg_crypto_payments_updated_at BEFORE UPDATE ON public.crypto_payments FOR EACH ROW EXECUTE FUNCTION public.pms_touch_updated_at();