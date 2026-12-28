-- ============================================================
--  Migration 018 : inscriptions, messages de contact, membres
--  (à appliquer après 017)
-- ============================================================

-- ------------------------------------------------------------
--  1. Événements : horaires et inscriptions
-- ------------------------------------------------------------
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS start_time time,
  ADD COLUMN IF NOT EXISTS end_time time,
  ADD COLUMN IF NOT EXISTS registration_open boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS capacity int CHECK (capacity IS NULL OR capacity > 0);

CREATE TABLE public.event_registrations (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id   uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  name       text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  email      text NOT NULL CHECK (email = lower(email) AND char_length(email) BETWEEN 6 AND 254),
  locale     text CHECK (locale IN ('fr', 'en', 'ar')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, email)
);

ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.event_registrations FROM anon, authenticated;
GRANT SELECT, DELETE ON public.event_registrations TO authenticated;
GRANT ALL ON public.event_registrations TO service_role;
CREATE POLICY event_registrations_select ON public.event_registrations
  FOR SELECT TO authenticated USING ((SELECT public.is_admin()));
CREATE POLICY event_registrations_delete ON public.event_registrations
  FOR DELETE TO authenticated USING ((SELECT public.is_admin()));

-- Places restantes, sans exposer qui est inscrit.
-- NULL = pas de limite ou inscriptions fermées.
CREATE OR REPLACE FUNCTION public.event_places_left(p_event_id uuid)
RETURNS int LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT greatest(0, e.capacity - (SELECT count(*)::int FROM public.event_registrations r WHERE r.event_id = e.id))
    FROM public.events e
   WHERE e.id = p_event_id AND e.published AND e.registration_open AND e.capacity IS NOT NULL;
$$;
REVOKE EXECUTE ON FUNCTION public.event_places_left(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.event_places_left(uuid) TO anon, authenticated, service_role;

-- Inscription atomique : la ligne de l'événement est verrouillée, deux
-- personnes ne peuvent pas prendre la même dernière place.
CREATE OR REPLACE FUNCTION public.register_for_event(p_event_id uuid, p_name text, p_email text, p_locale text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  ev public.events%ROWTYPE;
BEGIN
  SELECT * INTO ev FROM public.events WHERE id = p_event_id FOR UPDATE;
  IF NOT FOUND OR NOT ev.published OR NOT ev.registration_open
     OR ev.event_date < (now() AT TIME ZONE 'Europe/Paris')::date THEN
    RETURN 'closed';
  END IF;
  IF EXISTS (SELECT 1 FROM public.event_registrations WHERE event_id = p_event_id AND email = lower(p_email)) THEN
    RETURN 'ok';  -- déjà inscrit : même réponse, on ne révèle rien
  END IF;
  IF ev.capacity IS NOT NULL
     AND (SELECT count(*) FROM public.event_registrations WHERE event_id = p_event_id) >= ev.capacity THEN
    RETURN 'full';
  END IF;
  INSERT INTO public.event_registrations (event_id, name, email, locale)
  VALUES (p_event_id, p_name, lower(p_email), p_locale);
  RETURN 'ok';
END;
$$;
REVOKE EXECUTE ON FUNCTION public.register_for_event(uuid, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.register_for_event(uuid, text, text, text) TO service_role;

-- ------------------------------------------------------------
--  2. Messages de contact
-- ------------------------------------------------------------
CREATE TABLE public.contact_messages (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name text NOT NULL CHECK (char_length(first_name) BETWEEN 1 AND 100),
  last_name  text NOT NULL CHECK (char_length(last_name) BETWEEN 1 AND 100),
  email      text NOT NULL CHECK (char_length(email) BETWEEN 6 AND 254),
  message    text NOT NULL CHECK (char_length(message) BETWEEN 1 AND 5000),
  locale     text CHECK (locale IN ('fr', 'en', 'ar')),
  created_at timestamptz NOT NULL DEFAULT now(),
  handled_at timestamptz,
  handled_by text
);
CREATE INDEX contact_messages_created_idx ON public.contact_messages (created_at DESC);

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.contact_messages FROM anon, authenticated;
GRANT SELECT, DELETE ON public.contact_messages TO authenticated;
GRANT UPDATE (handled_at) ON public.contact_messages TO authenticated;
GRANT ALL ON public.contact_messages TO service_role;
CREATE POLICY contact_messages_select ON public.contact_messages
  FOR SELECT TO authenticated USING ((SELECT public.is_admin()));
CREATE POLICY contact_messages_update ON public.contact_messages
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY contact_messages_delete ON public.contact_messages
  FOR DELETE TO authenticated USING ((SELECT public.is_admin()));

CREATE OR REPLACE FUNCTION public.set_handled_by()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.handled_by := CASE WHEN NEW.handled_at IS NULL THEN NULL ELSE lower(auth.jwt() ->> 'email') END;
  RETURN NEW;
END;
$$;
CREATE TRIGGER contact_messages_handled_by
  BEFORE UPDATE OF handled_at ON public.contact_messages
  FOR EACH ROW EXECUTE FUNCTION public.set_handled_by();

CREATE TRIGGER contact_messages_global_cap
  BEFORE INSERT ON public.contact_messages
  FOR EACH ROW EXECUTE FUNCTION public.enforce_global_insert_cap();
CREATE TRIGGER event_registrations_global_cap
  BEFORE INSERT ON public.event_registrations
  FOR EACH ROW EXECUTE FUNCTION public.enforce_global_insert_cap();

-- ------------------------------------------------------------
--  3. Membres et cotisations
-- ------------------------------------------------------------
CREATE TABLE public.members (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name  text NOT NULL CHECK (char_length(first_name) BETWEEN 1 AND 100),
  last_name   text NOT NULL CHECK (char_length(last_name) BETWEEN 1 AND 100),
  email       text NOT NULL UNIQUE CHECK (email = lower(email) AND char_length(email) BETWEEN 6 AND 254),
  phone       text,
  institution text,
  joined_at   date NOT NULL DEFAULT current_date,
  active      boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER members_set_updated_at BEFORE UPDATE ON public.members
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Une ligne = cotisation payée pour cette année. Pas de ligne = non payée.
CREATE TABLE public.member_fees (
  member_id uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  year      int NOT NULL CHECK (year BETWEEN 2026 AND 2100),
  paid_at   date NOT NULL DEFAULT current_date,
  PRIMARY KEY (member_id, year)
);

ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.members FROM anon, authenticated;
ALTER TABLE public.member_fees ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.member_fees FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.members, public.member_fees TO authenticated;
GRANT ALL ON public.members, public.member_fees TO service_role;
CREATE POLICY members_admin_all ON public.members
  FOR ALL TO authenticated USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY member_fees_admin_all ON public.member_fees
  FOR ALL TO authenticated USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));

-- Candidature acceptée → membre. Revenir en arrière sur la candidature
-- ne supprime pas le membre : cela se fait à la main.
CREATE OR REPLACE FUNCTION public.accepted_application_to_member()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.members (first_name, last_name, email, phone, institution)
  VALUES (NEW.first_name, NEW.last_name, lower(NEW.email), NEW.phone, NEW.institution)
  ON CONFLICT (email) DO NOTHING;
  RETURN NULL;
END;
$$;
CREATE TRIGGER application_accepted
  AFTER UPDATE OF status ON public.membership_applications
  FOR EACH ROW WHEN (NEW.status = 'accepted' AND OLD.status IS DISTINCT FROM 'accepted')
  EXECUTE FUNCTION public.accepted_application_to_member();

-- Reprise des candidatures déjà acceptées
INSERT INTO public.members (first_name, last_name, email, phone, institution, joined_at)
SELECT first_name, last_name, lower(email), phone, institution, created_at::date
  FROM public.membership_applications
 WHERE status = 'accepted'
 ORDER BY created_at
ON CONFLICT (email) DO NOTHING;

-- ------------------------------------------------------------
--  4. Journal, purge, temps réel
-- ------------------------------------------------------------
DO $$
DECLARE tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['event_registrations', 'contact_messages', 'members', 'member_fees']
  LOOP
    EXECUTE format(
      'CREATE TRIGGER log_admin_change AFTER INSERT OR UPDATE OR DELETE ON public.%I
         FOR EACH ROW EXECUTE FUNCTION public.log_admin_change()', tbl);
  END LOOP;
END $$;

-- Journal : 12 mois. Inscriptions : 6 mois après l'événement.
CREATE OR REPLACE FUNCTION public.purge_expired_data()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  DELETE FROM public.admin_activity_log WHERE created_at < now() - interval '12 months';
  -- Purge automatique, pas une action de la personne connectée : on ne la journalise pas.
  PERFORM set_config('app.skip_admin_log', 'on', true);
  DELETE FROM public.event_registrations r USING public.events e
   WHERE e.id = r.event_id AND e.event_date < current_date - interval '6 months';
  PERFORM set_config('app.skip_admin_log', '', true);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.set_handled_by(), public.accepted_application_to_member(),
  public.purge_expired_data() FROM PUBLIC, anon, authenticated;

ALTER PUBLICATION supabase_realtime ADD TABLE public.contact_messages;
