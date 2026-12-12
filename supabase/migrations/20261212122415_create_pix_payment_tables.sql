/*
# Pix payment page: settings, payments and visit logs (single-owner admin)

1. Plain-English summary
- Creates the backend for a public Pix payment page plus a login-protected admin panel.
- The public page reads the Pix key and business name from `pix_settings` and inserts payment
  confirmations into `pix_payments` (payee name, reference, amount, confirmation status).
- Every visit to the public page inserts a row into `site_visits` (ip, city, device, referrer).
- The admin panel is protected by Supabase email/password login.

2. New Tables
- `pix_settings` — single-row configuration for the Pix key.
  - `id` (integer, primary key, fixed to 1)
  - `pix_key` (text) — the Pix "copia e cola" key or code
  - `payee_name` (text) — receiver display name
  - `updated_at` (timestamptz)
- `pix_payments` — payment confirmations shown in the admin panel.
  - `id` (uuid, primary key)
  - `payer_name` (text) — who paid
  - `reference` (text) — description/reference
  - `amount_cents` (integer) — amount in cents
  - `confirmed` (boolean) — confirmation status
  - `created_at` (timestamptz)
- `site_visits` — access log shown in the admin panel.
  - `id` (uuid, primary key)
  - `ip_address` (text)
  - `city` (text)
  - `device` (text)
  - `referrer` (text)
  - `created_at` (timestamptz)

3. Security
- RLS enabled on all three tables.
- `pix_settings` and `site_visits`: readable by anon+authenticated (public page needs them);
  writes blocked for anon on pix_settings (admin-only via authenticated), visits inserted by anon.
- `pix_payments`: INSERT open to anon+authenticated (public form), SELECT/UPDATE/DELETE
  restricted to authenticated (admin).
- Grants to `anon` and `authenticated` match the policy verbs exactly.

4. Notes
- Admin identity comes from Supabase Auth (auth.uid()), not custom auth tables.
*/

CREATE TABLE IF NOT EXISTS pix_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  pix_key text NOT NULL DEFAULT '',
  payee_name text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO pix_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS pix_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payer_name text NOT NULL,
  reference text NOT NULL DEFAULT '',
  amount_cents integer NOT NULL,
  confirmed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS site_visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_address text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  device text NOT NULL DEFAULT '',
  referrer text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pix_payments_created ON pix_payments (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_site_visits_created ON site_visits (created_at DESC);

ALTER TABLE pix_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE pix_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_visits ENABLE ROW LEVEL SECURITY;

-- pix_settings: public page reads it; only signed-in admin can change it
DROP POLICY IF EXISTS "Public can read pix settings" ON pix_settings;
CREATE POLICY "Public can read pix settings"
ON pix_settings FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Admin can update pix settings" ON pix_settings;
CREATE POLICY "Admin can update pix settings"
ON pix_settings FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- pix_payments: public submits confirmations; admin manages them
DROP POLICY IF EXISTS "Public can submit payments" ON pix_payments;
CREATE POLICY "Public can submit payments"
ON pix_payments FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Admin can view payments" ON pix_payments;
CREATE POLICY "Admin can view payments"
ON pix_payments FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Admin can update payments" ON pix_payments;
CREATE POLICY "Admin can update payments"
ON pix_payments FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Admin can delete payments" ON pix_payments;
CREATE POLICY "Admin can delete payments"
ON pix_payments FOR DELETE
TO authenticated
USING (true);

-- site_visits: public page logs a visit; admin views
DROP POLICY IF EXISTS "Public can log visits" ON site_visits;
CREATE POLICY "Public can log visits"
ON site_visits FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Admin can view visits" ON site_visits;
CREATE POLICY "Admin can view visits"
ON site_visits FOR SELECT
TO authenticated
USING (true);

GRANT SELECT ON pix_settings TO anon, authenticated;
GRANT UPDATE ON pix_settings TO authenticated;

GRANT INSERT ON pix_payments TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON pix_payments TO authenticated;

GRANT INSERT ON site_visits TO anon, authenticated;
GRANT SELECT ON site_visits TO authenticated;
