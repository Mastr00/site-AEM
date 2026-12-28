-- ============================================================
--  Migration 010 : Fix function_search_path_mutable
-- ============================================================
-- Pose explicitement search_path = public sur les fonctions
-- trigger qui n'avaient pas le set, pour silence le linter et
-- éviter une attaque par schéma malveillant. Aucun changement
-- de comportement.
-- ============================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_global_insert_cap()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  recent_count int;
  cap int;
BEGIN
  IF TG_TABLE_NAME = 'newsletter_subscribers' THEN
    cap := 100;
  ELSIF TG_TABLE_NAME = 'membership_applications' THEN
    cap := 30;
  ELSE
    cap := 200;
  END IF;

  EXECUTE format(
    'select count(*) from public.%I where created_at > now() - interval ''1 hour''',
    TG_TABLE_NAME
  ) INTO recent_count;

  IF recent_count >= cap THEN
    RAISE EXCEPTION 'global_insert_cap_exceeded: % for %', recent_count, TG_TABLE_NAME
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$$;
