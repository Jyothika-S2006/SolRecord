/*
# Seed the demo tenant account and sample records

1. New Rows
- One auth user: demo@solrecord.app with a fixed uuid (11111111-1111-1111-1111-111111111111) and password `demo1234`, email pre-confirmed. This is the shared "Try Demo Tenant" account.
- One matching auth.identities row (email provider).
- One profile row for the demo user, marked `is_demo = true` so the UI can label everything as sample data:
  - Full name "Demo Tenant (Sample)", property "1BHK Apartment, Indiranagar, Bengaluru", landlord "R. Sharma" (fictional).
  - Deposit ₹40,000, expected refund ₹32,000, refund deadline 2026-12-05, status "moving_out".
- Five chronological rental_records rows telling the story of a changing painting deduction:
  1. 2026-06-01 — ₹40,000 deposit paid (amount 40000, type deposit)
  2. 2026-09-14 — landlord verbally agreed to return the full deposit by Dec 5 (commitment)
  3. 2026-10-20 — proposed ₹3,000 painting deduction
  4. 2026-11-12 — message mentioning ₹5,000 for painting
  5. 2026-11-25 — newest update claiming ₹8,000 total deductions

2. Security
- Rows belong to the demo user, so owner-scoped RLS lets a signed-in-as-demo session read them; other users cannot see them.
- Idempotent: fixed uuids, NOT EXISTS guards and ON CONFLICT DO NOTHING, safe to re-run.

3. Notes
- Summaries carry "Demo record" wording so sample data is never presented as real evidence.
- The trigger `on_auth_user_created` fires for this manual insert too; profile insert uses ON CONFLICT so it stays safe.
*/

INSERT INTO auth.users (
  instance_id, id, aud, role, email,
  encrypted_password, email_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data
)
VALUES (
  '00000000-0000-0000-0000-000000000000',
  '11111111-1111-1111-1111-111111111111',
  'authenticated', 'authenticated', 'demo@solrecord.app',
  extensions.crypt('demo1234', extensions.gen_salt('bf')),
  now(), now(), now(),
  '{"provider":"email","providers":["email"]}', '{}'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
SELECT gen_random_uuid(), '11111111-1111-1111-1111-111111111111', 'email', 'email',
   jsonb_build_object('sub', '11111111-1111-1111-1111-111111111111', 'email', 'demo@solrecord.app', 'email_verified', true),
   now(), now(), now()
WHERE NOT EXISTS (
  SELECT 1 FROM auth.identities
  WHERE user_id = '11111111-1111-1111-1111-111111111111' AND provider_id = 'email'
);

INSERT INTO public.profiles (id, full_name, property_name, landlord_name, deposit_total, expected_refund, refund_deadline, status, is_demo)
VALUES ('11111111-1111-1111-1111-111111111111', 'Demo Tenant (Sample)', '1BHK Apartment, Indiranagar, Bengaluru', 'R. Sharma', 40000, 32000, '2026-12-05', 'moving_out', true)
ON CONFLICT (id) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  property_name = EXCLUDED.property_name,
  landlord_name = EXCLUDED.landlord_name,
  deposit_total = EXCLUDED.deposit_total,
  expected_refund = EXCLUDED.expected_refund,
  refund_deadline = EXCLUDED.refund_deadline,
  status = EXCLUDED.status,
  is_demo = EXCLUDED.is_demo;

INSERT INTO public.rental_records (id, user_id, raw_text, amount, amount_type, event_date, reason, deduction, is_commitment, summary, created_at)
VALUES
  ('22222222-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
   'Paid ₹40,000 security deposit to landlord R. Sharma for the 1BHK in Indiranagar, Bengaluru.',
   40000, 'deposit', '2026-06-01', NULL, NULL, false,
   'Demo record — paid the ₹40,000 security deposit.', '2026-06-01T10:00:00Z'),
  ('22222222-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111',
   'Landlord verbally agreed to return the full security deposit by December 5th.',
   40000, 'commitment', '2026-09-14', NULL, NULL, true,
   'Demo record — landlord verbally agreed to return the full deposit by December 5th.', '2026-09-14T10:00:00Z'),
  ('22222222-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111',
   'Landlord now says ₹3,000 will be deducted for painting the apartment.',
   NULL, 'deduction', '2026-10-20', 'Painting', 3000, false,
   'Demo record — landlord proposed a ₹3,000 painting deduction.', '2026-10-20T10:00:00Z'),
  ('22222222-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111',
   'Received a message saying painting charges will be ₹5,000 instead.',
   NULL, 'deduction', '2026-11-12', 'Painting', 5000, false,
   'Demo record — painting deduction mentioned as ₹5,000.', '2026-11-12T10:00:00Z'),
  ('22222222-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111111',
   'Latest update: landlord claims total deductions of ₹8,000 for painting and cleaning.',
   NULL, 'deduction', '2026-11-25', 'Painting and cleaning', 8000, false,
   'Demo record — landlord now claims ₹8,000 in total deductions.', '2026-11-25T10:00:00Z')
ON CONFLICT (id) DO NOTHING;