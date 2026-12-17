-- Pilot guest-column canonicalization.
-- Target: Neon Pilot Development branch only.
-- Apply manually only after backup + preflight; this file is NOT run by app startup.
-- Run as one transaction. PostgreSQL updates dependent indexes, constraints,
-- views, and foreign-key metadata when a column is renamed.

BEGIN;

DO $$
BEGIN
  IF to_regclass('public.guests') IS NULL THEN
    RAISE EXCEPTION 'Expected public.guests table is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='guests' AND column_name='preference'
  ) OR NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='guests' AND column_name='tracking_hash'
  ) OR NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='guests' AND column_name='joined_at'
  ) THEN
    RAISE EXCEPTION 'Expected legacy Pilot guest columns are not all present; stop and inspect schema';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='guests'
      AND column_name IN ('seating_preference','tracking_token_hash','created_at')
  ) THEN
    RAISE EXCEPTION 'One or more canonical guest columns already exist; stop and reconcile before applying';
  END IF;
END $$;

ALTER TABLE public.guests RENAME COLUMN preference TO seating_preference;
ALTER TABLE public.guests RENAME COLUMN tracking_hash TO tracking_token_hash;
ALTER TABLE public.guests RENAME COLUMN joined_at TO created_at;

COMMIT;

-- Post-migration verification (run separately):
-- SELECT column_name, data_type, is_nullable
-- FROM information_schema.columns
-- WHERE table_schema='public' AND table_name='guests'
-- ORDER BY ordinal_position;
-- Confirm canonical names exist, legacy names are absent, and row count,
-- primary/unique/check constraints, indexes, inbound FKs, and dependent views
-- match the pre-migration snapshot.
