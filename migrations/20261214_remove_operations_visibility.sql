BEGIN;
DO $$
BEGIN
  IF to_regclass('public.guests') IS NOT NULL THEN
    EXECUTE 'DROP TRIGGER IF EXISTS guest_operations_after_update ON public.guests';
  END IF;
  IF to_regclass('public.restaurant_settings') IS NOT NULL THEN
    EXECUTE 'DROP TRIGGER IF EXISTS waitlist_pause_after_change ON public.restaurant_settings';
  END IF;
  IF to_regclass('public.restaurant_tables') IS NOT NULL THEN
    EXECUTE 'DROP TRIGGER IF EXISTS named_inventory_after_update ON public.restaurant_tables';
  END IF;
  IF to_regclass('public.simple_table_capacity') IS NOT NULL THEN
    EXECUTE 'DROP TRIGGER IF EXISTS simple_inventory_after_update ON public.simple_table_capacity';
  END IF;
END $$;
DROP FUNCTION IF EXISTS public.record_guest_operations();
DROP FUNCTION IF EXISTS public.record_waitlist_pause();
DROP FUNCTION IF EXISTS public.record_inventory_operations();
DROP TABLE IF EXISTS public.wait_accuracy_samples;
DROP TABLE IF EXISTS public.staff_activity_events;
COMMIT;
