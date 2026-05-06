-- Status enum for monthly passes
DO $$ BEGIN
  CREATE TYPE public.monthly_pass_status AS ENUM ('pending','active','expired','blocked','rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Sequence for human-readable pass ids
CREATE SEQUENCE IF NOT EXISTS public.monthly_pass_seq START 1000;

CREATE OR REPLACE FUNCTION public.generate_monthly_pass_id()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  next_val bigint;
BEGIN
  next_val := nextval('public.monthly_pass_seq');
  RETURN 'MP-' || to_char(now(), 'YY') || '-' || lpad(next_val::text, 6, '0');
END;
$$;

CREATE TABLE IF NOT EXISTS public.monthly_passes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pass_id text NOT NULL UNIQUE DEFAULT public.generate_monthly_pass_id(),
  user_id uuid NOT NULL,
  zone_id uuid,
  vehicle_number text NOT NULL,
  vehicle_type text NOT NULL DEFAULT 'Sedan',
  owner_name text NOT NULL,
  phone text NOT NULL,
  email text NOT NULL,
  duration_months integer NOT NULL CHECK (duration_months IN (1,3,6,12)),
  amount numeric NOT NULL DEFAULT 0,
  start_date date,
  end_date date,
  status public.monthly_pass_status NOT NULL DEFAULT 'pending',
  qr_payload text,
  payment_status text NOT NULL DEFAULT 'unpaid',
  payment_ref text,
  notes text,
  approved_by uuid,
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_monthly_passes_user ON public.monthly_passes(user_id);
CREATE INDEX IF NOT EXISTS idx_monthly_passes_status ON public.monthly_passes(status);
CREATE INDEX IF NOT EXISTS idx_monthly_passes_vehicle ON public.monthly_passes(vehicle_number);

ALTER TABLE public.monthly_passes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users view own passes" ON public.monthly_passes
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "users insert own passes" ON public.monthly_passes
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users update own pending passes" ON public.monthly_passes
  FOR UPDATE USING (auth.uid() = user_id AND status IN ('pending'));
CREATE POLICY "admins view all passes" ON public.monthly_passes
  FOR SELECT USING (public.is_admin(auth.uid()));
CREATE POLICY "admins update passes" ON public.monthly_passes
  FOR UPDATE USING (public.is_admin(auth.uid()));
CREATE POLICY "admins delete passes" ON public.monthly_passes
  FOR DELETE USING (public.is_admin(auth.uid()));

CREATE TRIGGER trg_monthly_passes_updated
  BEFORE UPDATE ON public.monthly_passes
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Payments
CREATE TABLE IF NOT EXISTS public.monthly_pass_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pass_id uuid NOT NULL REFERENCES public.monthly_passes(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  amount numeric NOT NULL,
  method text NOT NULL DEFAULT 'mock_card',
  status text NOT NULL DEFAULT 'paid',
  transaction_ref text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.monthly_pass_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users view own pass payments" ON public.monthly_pass_payments
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "users insert own pass payments" ON public.monthly_pass_payments
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "admins view all pass payments" ON public.monthly_pass_payments
  FOR SELECT USING (public.is_admin(auth.uid()));

ALTER PUBLICATION supabase_realtime ADD TABLE public.monthly_passes;