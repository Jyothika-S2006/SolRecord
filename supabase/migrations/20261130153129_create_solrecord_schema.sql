/*
# Create SolRecord schema (records + profiles, owner-scoped)

1. New Tables
- `rental_records`: a voice/text-captured rental update. Columns:
  - `id` (uuid, primary key)
  - `user_id` (uuid, not null, defaults to the authenticated user) — owner, references auth.users
  - `raw_text` (text, not null) — the original dictated/typed text as entered by the tenant
  - `amount` (numeric(12,2), nullable) — amount in rupees parsed out of the text
  - `amount_type` (text, not null, default 'other') — one of 'deposit' | 'refund' | 'deduction' | 'commitment' | 'other'
  - `event_date` (date, nullable) — the date the record refers to (parsed or chosen)
  - `reason` (text, nullable) — stated reason, e.g. "painting"
  - `deduction` (numeric(12,2), nullable) — a proposed deduction amount
  - `is_commitment` (boolean, not null, default false) — true when the record contains a promise/commitment
  - `summary` (text, nullable) — short human-readable summary shown in the timeline
  - `created_at` (timestamptz, default now())
- `profiles`: one row per user with their tenancy summary. Columns:
  - `id` (uuid, primary key, matches auth.users.id)
  - `full_name` (text, nullable)
  - `property_name` (text, nullable)
  - `landlord_name` (text, nullable)
  - `deposit_total` (numeric(12,2), nullable)
  - `expected_refund` (numeric(12,2), nullable)
  - `refund_deadline` (date, nullable)
  - `status` (text, not null, default 'active') — 'active' | 'moving_out' | 'closed'
  - `is_demo` (boolean, not null, default false) — marks the shared demo account so the UI can label it as sample data
  - `created_at` (timestamptz, default now())

2. Security
- Enable RLS on both tables.
- Grant SELECT/INSERT/UPDATE/DELETE on `rental_records` and SELECT/UPDATE on `profiles` to `authenticated` only (the app requires sign-in; demo login is just a normal authenticated session).
- Owner-scoped CRUD: each authenticated user can only access rows they own via `auth.uid()`.
- `user_id` defaults to `auth.uid()` so client inserts that omit it still pass the INSERT policy.
- A trigger auto-creates a profile row for every new auth user.

3. Notes
- Schema is idempotent (IF NOT EXISTS / DROP POLICY IF EXISTS) so it is safe to re-run.
- No anon policies: unauthenticated visitors see nothing.
*/

CREATE TABLE IF NOT EXISTS rental_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  raw_text text NOT NULL,
  amount numeric(12,2),
  amount_type text NOT NULL DEFAULT 'other',
  event_date date,
  reason text,
  deduction numeric(12,2),
  is_commitment boolean NOT NULL DEFAULT false,
  summary text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  property_name text,
  landlord_name text,
  deposit_total numeric(12,2),
  expected_refund numeric(12,2),
  refund_deadline date,
  status text NOT NULL DEFAULT 'active',
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_rental_records_user_created
  ON rental_records (user_id, created_at DESC);

ALTER TABLE rental_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON rental_records TO authenticated;
GRANT SELECT, UPDATE ON profiles TO authenticated;

DROP POLICY IF EXISTS "Users can view own records" ON rental_records;
CREATE POLICY "Users can view own records"
ON rental_records FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own records" ON rental_records;
CREATE POLICY "Users can insert own records"
ON rental_records FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own records" ON rental_records;
CREATE POLICY "Users can update own records"
ON rental_records FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own records" ON rental_records;
CREATE POLICY "Users can delete own records"
ON rental_records FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
CREATE POLICY "Users can view own profile"
ON profiles FOR SELECT
TO authenticated
USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile"
ON profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id) VALUES (NEW.id);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon;