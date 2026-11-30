/*
  Add structured commitment details and a tenant-managed status to rental records.
  Existing rows remain valid and default to pending.
*/

ALTER TABLE public.rental_records
  ADD COLUMN IF NOT EXISTS commitment_text text,
  ADD COLUMN IF NOT EXISTS promised_refund_date date,
  ADD COLUMN IF NOT EXISTS commitment_status text NOT NULL DEFAULT 'pending';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'rental_records_commitment_status_check'
      AND conrelid = 'public.rental_records'::regclass
  ) THEN
    ALTER TABLE public.rental_records
      ADD CONSTRAINT rental_records_commitment_status_check
      CHECK (commitment_status IN ('pending', 'updated', 'completed'));
  END IF;
END;
$$;

UPDATE public.rental_records
SET commitment_text = 'Landlord verbally agreed to return the deposit by December 5, 2026.',
    promised_refund_date = '2026-12-05'
WHERE id = '22222222-0000-0000-0000-000000000002'
  AND commitment_text IS NULL;
