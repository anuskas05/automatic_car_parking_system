
-- ============= ENUMS =============
CREATE TYPE public.app_role AS ENUM ('user', 'admin', 'super_admin');
CREATE TYPE public.slot_status AS ENUM ('free', 'occupied', 'reserved', 'maintenance');
CREATE TYPE public.booking_status AS ENUM ('pending', 'confirmed', 'active', 'completed', 'cancelled', 'expired');
CREATE TYPE public.payment_status AS ENUM ('pending', 'succeeded', 'failed', 'refunded');
CREATE TYPE public.toll_direction AS ENUM ('entry', 'exit');

-- ============= PROFILES =============
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  system_user_id TEXT UNIQUE NOT NULL,
  face_photo_url TEXT,
  suspended BOOLEAN NOT NULL DEFAULT false,
  onboarding_complete BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- ============= USER ROLES =============
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- security definer to prevent RLS recursion
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role IN ('admin', 'super_admin')
  );
$$;

-- ============= VEHICLES =============
CREATE TABLE public.vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  number_plate TEXT NOT NULL,
  make TEXT,
  model TEXT,
  color TEXT,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_vehicles_user ON public.vehicles(user_id);
CREATE INDEX idx_vehicles_plate ON public.vehicles(number_plate);

-- ============= DRIVING LICENSES =============
CREATE TABLE public.driving_licenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  license_number TEXT NOT NULL,
  name_on_license TEXT NOT NULL,
  expiry_date DATE,
  document_url TEXT,
  verified BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.driving_licenses ENABLE ROW LEVEL SECURITY;

-- ============= PARKING ZONES =============
CREATE TABLE public.parking_zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  hourly_rate NUMERIC(10,2) NOT NULL DEFAULT 50.00,
  total_slots INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.parking_zones ENABLE ROW LEVEL SECURITY;

-- ============= PARKING SLOTS =============
CREATE TABLE public.parking_slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id UUID NOT NULL REFERENCES public.parking_zones(id) ON DELETE CASCADE,
  slot_number TEXT NOT NULL,
  status public.slot_status NOT NULL DEFAULT 'free',
  sensor_distance NUMERIC(6,2),
  last_updated TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (zone_id, slot_number)
);
ALTER TABLE public.parking_slots ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_slots_zone ON public.parking_slots(zone_id);
ALTER PUBLICATION supabase_realtime ADD TABLE public.parking_slots;

-- ============= BOOKINGS =============
CREATE TABLE public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  vehicle_id UUID REFERENCES public.vehicles(id) ON DELETE SET NULL,
  zone_id UUID NOT NULL REFERENCES public.parking_zones(id) ON DELETE RESTRICT,
  slot_id UUID REFERENCES public.parking_slots(id) ON DELETE SET NULL,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  status public.booking_status NOT NULL DEFAULT 'pending',
  total_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  reward_points_earned INT NOT NULL DEFAULT 0,
  reward_points_redeemed INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_bookings_user ON public.bookings(user_id);
CREATE INDEX idx_bookings_status ON public.bookings(status);

-- ============= PAYMENTS =============
CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount NUMERIC(10,2) NOT NULL,
  method TEXT NOT NULL DEFAULT 'mock_card',
  status public.payment_status NOT NULL DEFAULT 'pending',
  transaction_ref TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- ============= REWARDS LEDGER =============
CREATE TABLE public.rewards_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  points INT NOT NULL,
  reason TEXT NOT NULL,
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.rewards_ledger ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_rewards_user ON public.rewards_ledger(user_id);

-- ============= TOLL LOG =============
CREATE TABLE public.toll_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  vehicle_id UUID REFERENCES public.vehicles(id) ON DELETE SET NULL,
  plate_recognized TEXT NOT NULL,
  face_match_score NUMERIC(4,3),
  direction public.toll_direction NOT NULL,
  zone_id UUID REFERENCES public.parking_zones(id) ON DELETE SET NULL,
  charge NUMERIC(10,2) NOT NULL DEFAULT 0,
  photo_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.toll_log ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_toll_user ON public.toll_log(user_id);

-- ============= BLACKLIST =============
CREATE TABLE public.blacklist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  number_plate TEXT NOT NULL UNIQUE,
  reason TEXT NOT NULL,
  added_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.blacklist ENABLE ROW LEVEL SECURITY;

-- ============= ADMIN AUDIT =============
CREATE TABLE public.admin_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  target_type TEXT,
  target_id TEXT,
  details JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.admin_audit ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_audit_admin ON public.admin_audit(admin_id);

-- ============= CHATBOT SESSIONS =============
CREATE TABLE public.chatbot_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'New chat',
  messages JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.chatbot_sessions ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_chat_user ON public.chatbot_sessions(user_id);

-- ============= SYSTEM CONFIG =============
CREATE TABLE public.system_config (
  id INT PRIMARY KEY DEFAULT 1,
  reward_rate INT NOT NULL DEFAULT 10,         -- points per ₹100 spent
  max_booking_hours INT NOT NULL DEFAULT 12,
  recognition_threshold NUMERIC(4,3) NOT NULL DEFAULT 0.850,
  toll_base_charge NUMERIC(10,2) NOT NULL DEFAULT 50.00,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT single_row CHECK (id = 1)
);
ALTER TABLE public.system_config ENABLE ROW LEVEL SECURITY;
INSERT INTO public.system_config (id) VALUES (1);

-- ============= WEBHOOK KEYS =============
CREATE TABLE public.webhook_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  key_hash TEXT NOT NULL UNIQUE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  last_used_at TIMESTAMPTZ,
  revoked BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.webhook_keys ENABLE ROW LEVEL SECURITY;

-- ============= POLICIES =============

-- profiles
CREATE POLICY "users view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "admins view all profiles" ON public.profiles FOR SELECT USING (public.is_admin(auth.uid()));
CREATE POLICY "users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "admins update profiles" ON public.profiles FOR UPDATE USING (public.is_admin(auth.uid()));

-- user_roles
CREATE POLICY "users view own roles" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "admins view all roles" ON public.user_roles FOR SELECT USING (public.is_admin(auth.uid()));
CREATE POLICY "super admins manage roles" ON public.user_roles FOR ALL USING (public.has_role(auth.uid(), 'super_admin'));

-- vehicles
CREATE POLICY "users manage own vehicles" ON public.vehicles FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "admins view all vehicles" ON public.vehicles FOR SELECT USING (public.is_admin(auth.uid()));

-- driving_licenses
CREATE POLICY "users manage own license" ON public.driving_licenses FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "admins view all licenses" ON public.driving_licenses FOR SELECT USING (public.is_admin(auth.uid()));

-- parking_zones — public read, admin write
CREATE POLICY "anyone view zones" ON public.parking_zones FOR SELECT USING (true);
CREATE POLICY "admins manage zones" ON public.parking_zones FOR ALL USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

-- parking_slots — public read, admin write
CREATE POLICY "anyone view slots" ON public.parking_slots FOR SELECT USING (true);
CREATE POLICY "admins manage slots" ON public.parking_slots FOR ALL USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

-- bookings
CREATE POLICY "users view own bookings" ON public.bookings FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "users insert own bookings" ON public.bookings FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users update own bookings" ON public.bookings FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "admins view all bookings" ON public.bookings FOR SELECT USING (public.is_admin(auth.uid()));
CREATE POLICY "admins update bookings" ON public.bookings FOR UPDATE USING (public.is_admin(auth.uid()));

-- payments
CREATE POLICY "users view own payments" ON public.payments FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "users insert own payments" ON public.payments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "admins view all payments" ON public.payments FOR SELECT USING (public.is_admin(auth.uid()));

-- rewards_ledger
CREATE POLICY "users view own rewards" ON public.rewards_ledger FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "admins view all rewards" ON public.rewards_ledger FOR SELECT USING (public.is_admin(auth.uid()));

-- toll_log
CREATE POLICY "users view own toll" ON public.toll_log FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "admins view all toll" ON public.toll_log FOR SELECT USING (public.is_admin(auth.uid()));
CREATE POLICY "admins insert toll" ON public.toll_log FOR INSERT WITH CHECK (public.is_admin(auth.uid()));

-- blacklist
CREATE POLICY "admins manage blacklist" ON public.blacklist FOR ALL USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

-- admin_audit
CREATE POLICY "admins view audit" ON public.admin_audit FOR SELECT USING (public.is_admin(auth.uid()));
CREATE POLICY "admins insert audit" ON public.admin_audit FOR INSERT WITH CHECK (public.is_admin(auth.uid()));

-- chatbot_sessions
CREATE POLICY "users manage own chats" ON public.chatbot_sessions FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- system_config — anyone read, admin write
CREATE POLICY "anyone view config" ON public.system_config FOR SELECT USING (true);
CREATE POLICY "admins update config" ON public.system_config FOR UPDATE USING (public.is_admin(auth.uid()));

-- webhook_keys
CREATE POLICY "admins manage webhook keys" ON public.webhook_keys FOR ALL USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

-- ============= TRIGGERS =============

-- auto-update updated_at
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_bookings_updated BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_chats_updated BEFORE UPDATE ON public.chatbot_sessions FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- on signup: create profile + default role
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_sysid TEXT;
BEGIN
  new_sysid := 'SP-' || to_char(now(), 'YY') || '-' || lpad((floor(random() * 1000000))::text, 6, '0');
  INSERT INTO public.profiles (id, display_name, system_user_id)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)), new_sysid);
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============= SEED ZONES + SLOTS =============
INSERT INTO public.parking_zones (code, name, description, hourly_rate, total_slots) VALUES
  ('A', 'Zone A — Main Lot', 'Closest to the entrance, premium parking', 80.00, 12),
  ('B', 'Zone B — General', 'General parking, well-lit', 50.00, 16),
  ('C', 'Zone C — Long-stay', 'Discounted long-stay parking', 35.00, 12);

DO $$
DECLARE
  z RECORD;
  i INT;
BEGIN
  FOR z IN SELECT id, code, total_slots FROM public.parking_zones LOOP
    FOR i IN 1..z.total_slots LOOP
      INSERT INTO public.parking_slots (zone_id, slot_number, status)
      VALUES (z.id, z.code || '-' || lpad(i::text, 2, '0'),
        CASE WHEN random() < 0.35 THEN 'occupied'::public.slot_status
             WHEN random() < 0.1  THEN 'reserved'::public.slot_status
             ELSE 'free'::public.slot_status END);
    END LOOP;
  END LOOP;
END $$;
