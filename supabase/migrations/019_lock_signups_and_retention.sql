-- ============================================================
--  Migration 019 : création de compte réservée à l'équipe,
--  durées de conservation appliquées chaque nuit
--  (à appliquer après 018)
-- ============================================================

-- ------------------------------------------------------------
--  1. Seule une adresse active de admin_users peut ouvrir un compte.
--  Ne pas désactiver « Allow new users to sign up » dans Supabase :
--  un nouvel admin ne pourrait plus se connecter la première fois.
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.only_admins_get_accounts()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.email IS NOT DISTINCT FROM OLD.email THEN
    RETURN NEW;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.admin_users WHERE email = lower(NEW.email::text) AND active
  ) THEN
    RAISE EXCEPTION 'signup_not_allowed' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.only_admins_get_accounts() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS only_admins_get_accounts ON auth.users;
CREATE TRIGGER only_admins_get_accounts
  BEFORE INSERT OR UPDATE OF email ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.only_admins_get_accounts();

-- ------------------------------------------------------------
--  2. Durées annoncées dans les mentions légales.
--  Toute modification ici doit être reportée dans legal.* (fr, en, ar).
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.purge_expired_data()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- Purge automatique, pas une action de la personne connectée.
  PERFORM set_config('app.skip_admin_log', 'on', true);

  DELETE FROM public.admin_activity_log WHERE created_at < now() - interval '12 months';
  DELETE FROM public.rate_limit_events WHERE created_at < now() - interval '24 hours';
  DELETE FROM public.contact_messages WHERE created_at < now() - interval '12 months';
  DELETE FROM public.newsletter_subscribers
   WHERE NOT confirmed AND created_at < now() - interval '30 days';
  DELETE FROM public.event_registrations r USING public.events e
   WHERE e.id = r.event_id AND e.event_date < current_date - interval '6 months';

  -- Candidatures refusées ou archivées. Celles en attente ne sont pas touchées.
  DELETE FROM public.membership_applications
   WHERE status IN ('rejected', 'archived') AND created_at < now() - interval '12 months';

  -- Anciens membres, avec leur candidature.
  WITH gone AS (
    DELETE FROM public.members
     WHERE NOT active AND updated_at < now() - interval '3 years'
     RETURNING email
  )
  DELETE FROM public.membership_applications a USING gone
   WHERE lower(a.email) = gone.email AND a.status = 'accepted';

  PERFORM set_config('app.skip_admin_log', '', true);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.purge_expired_data() FROM PUBLIC, anon, authenticated;

-- Chaque nuit à 3 h 17 UTC, en plus du passage à chaque connexion d'admin.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'pg_cron') THEN
    CREATE EXTENSION IF NOT EXISTS pg_cron;
    PERFORM cron.schedule('purge-expired-data', '17 3 * * *', 'SELECT public.purge_expired_data()');
  END IF;
END $$;
