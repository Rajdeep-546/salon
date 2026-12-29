-- MAISON STUDIO — Production Supabase PostgreSQL Migration
-- Includes normalized multi-branch-ready schema, GiST overlap exclusion constraint,
-- Row Level Security (RLS) policies, and Realtime publication hooks.

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE IF NOT EXISTS salons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS roles (
  name text PRIMARY KEY
);
INSERT INTO roles (name) VALUES
  ('super_admin'), ('manager'), ('receptionist'), ('stylist'), ('customer')
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  phone text,
  loyalty_points integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS user_roles (
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role_name text NOT NULL REFERENCES roles(name),
  salon_id uuid REFERENCES salons(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, role_name)
);

CREATE TABLE IF NOT EXISTS salon_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  brand_name text NOT NULL DEFAULT 'MAISON STUDIO',
  tagline text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT 'Bengaluru',
  phone text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  whatsapp text NOT NULL DEFAULT '',
  maps_url text NOT NULL DEFAULT '',
  timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  currency text NOT NULL DEFAULT 'INR',
  advance_booking_days integer NOT NULL DEFAULT 30,
  slot_interval_min integer NOT NULL DEFAULT 15,
  reservation_ttl_min integer NOT NULL DEFAULT 10,
  cancellation_hours integer NOT NULL DEFAULT 2,
  queue_paused boolean NOT NULL DEFAULT false,
  queue_pause_reason text,
  max_queue_capacity integer NOT NULL DEFAULT 18,
  accent_color text NOT NULL DEFAULT '#A48A63',
  demo_mode boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS business_hours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  day_of_week smallint NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  is_open boolean NOT NULL DEFAULT true,
  open_time time NOT NULL,
  close_time time NOT NULL,
  UNIQUE (salon_id, day_of_week)
);

CREATE TABLE IF NOT EXISTS holidays (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  holiday_date date NOT NULL,
  label text NOT NULL,
  UNIQUE (salon_id, holiday_date)
);

CREATE TABLE IF NOT EXISTS status_overrides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  override_code text NOT NULL,
  reason text,
  expires_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  profile_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  designation text NOT NULL,
  bio text NOT NULL DEFAULT '',
  experience_years integer NOT NULL DEFAULT 3,
  specializations text[] NOT NULL DEFAULT '{}',
  portrait_url text NOT NULL DEFAULT '',
  rating numeric(3,2) NOT NULL DEFAULT 4.90,
  review_count integer NOT NULL DEFAULT 0,
  is_available_now boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  commission_percent numeric(5,2) NOT NULL DEFAULT 20.00
);

CREATE TABLE IF NOT EXISTS staff_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id uuid NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  day_of_week smallint NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  work_start time NOT NULL,
  work_end time NOT NULL,
  UNIQUE (staff_id, day_of_week)
);

CREATE TABLE IF NOT EXISTS staff_breaks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id uuid NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  day_of_week smallint NOT NULL,
  break_start time NOT NULL,
  break_end time NOT NULL
);

CREATE TABLE IF NOT EXISTS staff_leave (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id uuid NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  leave_date date NOT NULL,
  reason text,
  UNIQUE (staff_id, leave_date)
);

CREATE TABLE IF NOT EXISTS service_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES service_categories(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text NOT NULL,
  details text NOT NULL DEFAULT '',
  price_inr integer NOT NULL CHECK (price_inr >= 0),
  is_starting_price boolean NOT NULL DEFAULT false,
  duration_min integer NOT NULL CHECK (duration_min > 0),
  cleanup_buffer_min integer NOT NULL DEFAULT 10,
  image_url text NOT NULL DEFAULT '',
  is_featured boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  discount_percent integer NOT NULL DEFAULT 0 CHECK (discount_percent BETWEEN 0 AND 90)
);

CREATE TABLE IF NOT EXISTS staff_services (
  staff_id uuid NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  service_id uuid NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  PRIMARY KEY (staff_id, service_id)
);

CREATE TABLE IF NOT EXISTS customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  phone text NOT NULL,
  email text,
  internal_notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Atomic double-booking prevention at PostgreSQL engine level using GiST EXCLUDE
CREATE TABLE IF NOT EXISTS appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  booking_code text UNIQUE NOT NULL,
  access_token text UNIQUE NOT NULL,
  customer_id uuid REFERENCES customers(id) ON DELETE SET NULL,
  stylist_id uuid NOT NULL REFERENCES staff(id),
  slot_range tstzrange NOT NULL,
  total_duration_min integer NOT NULL,
  total_price_inr integer NOT NULL,
  status text NOT NULL DEFAULT 'confirmed'
    CHECK (status IN ('pending','confirmed','arrived','in_service','completed','cancelled','no_show')),
  payment_status text NOT NULL DEFAULT 'unpaid',
  payment_method text NOT NULL DEFAULT 'salon',
  idempotency_key text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT no_overlapping_stylist_appointments
    EXCLUDE USING gist (stylist_id WITH =, slot_range WITH &&)
    WHERE (status NOT IN ('cancelled', 'no_show', 'completed'))
);

CREATE TABLE IF NOT EXISTS appointment_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id uuid NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  service_id uuid NOT NULL REFERENCES services(id),
  service_name_snapshot text NOT NULL,
  price_inr_snapshot integer NOT NULL,
  duration_min_snapshot integer NOT NULL
);

CREATE TABLE IF NOT EXISTS appointment_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id uuid NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  from_status text,
  to_status text NOT NULL,
  changed_by uuid REFERENCES profiles(id),
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS slot_reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stylist_id uuid NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  slot_range tstzrange NOT NULL,
  session_token text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS queue_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  queue_date date NOT NULL,
  token_number text NOT NULL,
  token_seq integer NOT NULL,
  access_token text UNIQUE NOT NULL,
  customer_id uuid REFERENCES customers(id) ON DELETE SET NULL,
  service_summary text NOT NULL,
  preferred_stylist_id uuid REFERENCES staff(id),
  assigned_stylist_id uuid REFERENCES staff(id),
  estimated_duration_min integer NOT NULL DEFAULT 30,
  quoted_price_inr integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'waiting',
  checked_in_at timestamptz,
  called_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  manual_delay_min integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS queue_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  queue_entry_id uuid NOT NULL REFERENCES queue_entries(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  actor text,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  appointment_id uuid REFERENCES appointments(id),
  queue_entry_id uuid REFERENCES queue_entries(id),
  amount_inr integer NOT NULL,
  method text NOT NULL,
  status text NOT NULL DEFAULT 'paid',
  reference text,
  paid_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  customer_id uuid REFERENCES customers(id),
  stylist_id uuid REFERENCES staff(id),
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text NOT NULL,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  channel text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notification_preferences (
  profile_id uuid PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  sms boolean NOT NULL DEFAULT true,
  whatsapp boolean NOT NULL DEFAULT true,
  email boolean NOT NULL DEFAULT true,
  web_push boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS gallery (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  title text NOT NULL,
  category text NOT NULL,
  image_url text NOT NULL,
  before_image_url text,
  stylist_id uuid REFERENCES staff(id),
  service_id uuid REFERENCES services(id),
  caption text NOT NULL DEFAULT '',
  consent_granted boolean NOT NULL DEFAULT false,
  is_featured boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS promotions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  code text UNIQUE NOT NULL,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  discount_percent integer NOT NULL,
  min_spend_inr integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  valid_until date
);

CREATE TABLE IF NOT EXISTS loyalty_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  points_delta integer NOT NULL,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS website_content (
  key text PRIMARY KEY,
  salon_id uuid NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  section text NOT NULL,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES profiles(id),
  actor_role text,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable Row Level Security (RLS)
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE gallery ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE queue_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Public read policies for catalog data
CREATE POLICY "Public can view active services" ON services FOR SELECT USING (is_active = true);
CREATE POLICY "Public can view categories" ON service_categories FOR SELECT USING (true);
CREATE POLICY "Public can view active staff" ON staff FOR SELECT USING (is_active = true);
CREATE POLICY "Public can view consented gallery" ON gallery FOR SELECT USING (consent_granted = true);

-- Customer isolation
CREATE POLICY "Users read own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

-- Staff/Admin helper function
CREATE OR REPLACE FUNCTION public.has_staff_role(uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_id = uid AND role_name IN ('super_admin', 'manager', 'receptionist', 'stylist')
  );
$$;

CREATE POLICY "Staff manage appointments" ON appointments
  FOR ALL USING (public.has_staff_role(auth.uid()));
CREATE POLICY "Staff manage queue" ON queue_entries
  FOR ALL USING (public.has_staff_role(auth.uid()));
CREATE POLICY "Staff view payments" ON payments
  FOR SELECT USING (public.has_staff_role(auth.uid()));
CREATE POLICY "Admins view audit logs" ON audit_logs
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role_name IN ('super_admin', 'manager')
  ));

-- Enable Supabase Realtime on live tables
ALTER PUBLICATION supabase_realtime ADD TABLE queue_entries;
ALTER PUBLICATION supabase_realtime ADD TABLE appointments;
ALTER PUBLICATION supabase_realtime ADD TABLE status_overrides;
