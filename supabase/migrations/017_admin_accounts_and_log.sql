-- ============================================================
--  Migration 017 : comptes admin individuels + journal d'activité
-- ============================================================
--  Avant : une seule adresse admin, écrite en dur dans les policies.
--  Après : une table `admin_users` (une ligne par personne) et un
--  journal alimenté par des triggers, que personne ne peut modifier
--  depuis le site.
--
--  Rôles :
--    owner : gère les comptes et lit tout le journal
--    admin : gère le contenu, ne voit que ses propres lignes
-- ============================================================

CREATE TABLE public.admin_users (
  email      text PRIMARY KEY
             CHECK (email = lower(email) AND email ~ '^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$'),
  full_name  text NOT NULL CHECK (char_length(full_name) BETWEEN 1 AND 100),
  role       text NOT NULL DEFAULT 'admin' CHECK (role IN ('owner', 'admin')),
  active     boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.admin_users (email, full_name, role)
VALUES ('aem.nice.contact@gmail.com', 'Bureau AEM', 'owner');

-- ------------------------------------------------------------
--  Qui parle ?
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_admin_email()
RETURNS text LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT lower(auth.jwt() ->> 'email');
$$;

-- Même nom et même signature qu'avant : toutes les policies qui
-- appellent is_admin() suivent automatiquement la nouvelle table.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE email = lower(auth.jwt() ->> 'email') AND active
  );
$$;

CREATE OR REPLACE FUNCTION public.is_owner()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE email = lower(auth.jwt() ->> 'email') AND active AND role = 'owner'
  );
$$;

REVOKE EXECUTE ON FUNCTION public.current_admin_email(), public.is_owner() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_admin_email(), public.is_owner() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;

-- ------------------------------------------------------------
--  Droits sur admin_users (pas de suppression : on désactive)
-- ------------------------------------------------------------
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_users FROM anon, authenticated;
GRANT SELECT, INSERT ON public.admin_users TO authenticated;
GRANT UPDATE (full_name, role, active) ON public.admin_users TO authenticated;
GRANT ALL ON public.admin_users TO service_role;

CREATE POLICY admin_users_select ON public.admin_users
  FOR SELECT TO authenticated USING ((SELECT public.is_admin()));
CREATE POLICY admin_users_insert ON public.admin_users
  FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_owner()));
CREATE POLICY admin_users_update ON public.admin_users
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_owner())) WITH CHECK ((SELECT public.is_owner()));

-- Il doit toujours rester un responsable actif, sinon plus personne
-- ne pourrait gérer les comptes.
CREATE OR REPLACE FUNCTION public.keep_one_owner()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('admin_users_owner'));
  IF NOT EXISTS (SELECT 1 FROM public.admin_users WHERE role = 'owner' AND active) THEN
    RAISE EXCEPTION 'last_owner' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NULL;
END;
$$;
CREATE TRIGGER admin_users_keep_owner
  AFTER UPDATE OR DELETE ON public.admin_users
  FOR EACH ROW EXECUTE FUNCTION public.keep_one_owner();

-- ------------------------------------------------------------
--  Journal
-- ------------------------------------------------------------
CREATE TABLE public.admin_activity_log (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at  timestamptz NOT NULL DEFAULT now(),
  actor_email text NOT NULL,
  action      text NOT NULL,   -- login | logout | export | send | insert | update | delete
  entity      text,            -- nom de la table concernée
  entity_id   text,
  label       text,            -- titre, nom ou numéro, pour relire le journal
  details     jsonb            -- champs modifiés, changement de statut, motif
);
CREATE INDEX admin_activity_log_created_idx ON public.admin_activity_log (created_at DESC);
CREATE INDEX admin_activity_log_actor_idx ON public.admin_activity_log (actor_email, created_at DESC);

ALTER TABLE public.admin_activity_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_activity_log FROM anon, authenticated;
-- Lecture seule : aucun droit d'écriture, l'ajout passe par les
-- fonctions SECURITY DEFINER ci-dessous.
GRANT SELECT ON public.admin_activity_log TO authenticated;
GRANT SELECT, INSERT ON public.admin_activity_log TO service_role;
CREATE POLICY admin_activity_log_select ON public.admin_activity_log
  FOR SELECT TO authenticated
  USING (
    (SELECT public.is_owner())
    OR ((SELECT public.is_admin()) AND actor_email = (SELECT public.current_admin_email()))
  );

-- Trigger générique. Les écritures sans utilisateur connecté
-- (formulaires publics, service_role) ne sont pas des actions d'admin.
-- On garde le NOM des champs modifiés, pas leur contenu.
CREATE OR REPLACE FUNCTION public.log_admin_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  actor   text := lower(auth.jwt() ->> 'email');
  old_row jsonb := CASE WHEN TG_OP <> 'INSERT' THEN to_jsonb(OLD) END;
  new_row jsonb := CASE WHEN TG_OP <> 'DELETE' THEN to_jsonb(NEW) END;
  r       jsonb := coalesce(new_row, old_row);
  fields  text[];
  info    jsonb;
BEGIN
  -- Effets en cascade (trigger dans un trigger) : l'action d'origine suffit.
  IF pg_trigger_depth() > 1 OR actor IS NULL OR actor = '' OR current_setting('app.skip_admin_log', true) = 'on' THEN
    RETURN NULL;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    SELECT array_agg(k ORDER BY k) INTO fields
      FROM jsonb_object_keys(new_row) AS k
     WHERE new_row -> k IS DISTINCT FROM old_row -> k
       AND k NOT IN ('updated_at', 'handled_by');
    IF fields IS NULL THEN RETURN NULL; END IF;
    info := jsonb_build_object('fields', to_jsonb(fields));
    IF 'status' = ANY (fields) THEN
      info := info || jsonb_build_object('from', old_row ->> 'status', 'to', new_row ->> 'status');
    END IF;
    IF 'published' = ANY (fields) THEN
      info := info || jsonb_build_object('published', new_row -> 'published');
    END IF;
    IF 'active' = ANY (fields) THEN
      info := info || jsonb_build_object('active', new_row -> 'active');
    END IF;
  ELSIF TG_TABLE_NAME = 'member_fees' THEN
    info := jsonb_build_object('year', r -> 'year');
    r := r || (SELECT jsonb_build_object('name', concat_ws(' ', m.first_name, m.last_name))
                 FROM public.members m WHERE m.id = (r ->> 'member_id')::uuid);
  END IF;

  INSERT INTO public.admin_activity_log (actor_email, action, entity, entity_id, label, details)
  VALUES (
    actor, lower(TG_OP), TG_TABLE_NAME,
    coalesce(r ->> 'id', r ->> 'member_id', r ->> 'email'),
    left(coalesce(
      r ->> 'title', r ->> 'subject', r ->> 'invoice_number', r ->> 'full_name',
      nullif(trim(concat_ws(' ', r ->> 'first_name', r ->> 'last_name')), ''),
      r ->> 'name', r ->> 'email'
    ), 200),
    info
  );
  RETURN NULL;
END;
$$;

DO $$
DECLARE tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['admin_users', 'events', 'membership_applications',
                             'newsletter_subscribers', 'newsletter_campaigns', 'invoices']
  LOOP
    EXECUTE format(
      'CREATE TRIGGER log_admin_change AFTER INSERT OR UPDATE OR DELETE ON public.%I
         FOR EACH ROW EXECUTE FUNCTION public.log_admin_change()', tbl);
  END LOOP;
END $$;

-- Ce que la base ne peut pas voir seule : connexions (avec leur
-- motif), déconnexions et exports CSV.
CREATE OR REPLACE FUNCTION public.log_admin_event(p_action text, p_note text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  IF p_action NOT IN ('login', 'logout', 'export') THEN
    RAISE EXCEPTION 'invalid_action' USING ERRCODE = '22023';
  END IF;
  IF p_action = 'login' AND coalesce(trim(p_note), '') = '' THEN
    RAISE EXCEPTION 'reason_required' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.admin_activity_log (actor_email, action, details)
  VALUES (public.current_admin_email(), p_action,
          CASE WHEN p_note IS NOT NULL THEN jsonb_build_object('note', left(trim(p_note), 300)) END);

  IF p_action = 'login' THEN
    PERFORM public.purge_expired_data();
  END IF;
END;
$$;

-- Durée de conservation. Complétée par la migration 018.
CREATE OR REPLACE FUNCTION public.purge_expired_data()
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  DELETE FROM public.admin_activity_log WHERE created_at < now() - interval '12 months';
$$;

REVOKE EXECUTE ON FUNCTION public.log_admin_change(), public.keep_one_owner(),
  public.purge_expired_data(), public.log_admin_event(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.log_admin_event(text, text) TO authenticated;

-- ------------------------------------------------------------
--  Remplace l'adresse écrite en dur par is_admin()
-- ------------------------------------------------------------
DROP POLICY IF EXISTS admin_can_select ON public.membership_applications;
DROP POLICY IF EXISTS admin_can_update ON public.membership_applications;
DROP POLICY IF EXISTS admin_can_delete ON public.membership_applications;
CREATE POLICY admin_can_select ON public.membership_applications
  FOR SELECT TO authenticated USING ((SELECT public.is_admin()));
CREATE POLICY admin_can_update ON public.membership_applications
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY admin_can_delete ON public.membership_applications
  FOR DELETE TO authenticated USING ((SELECT public.is_admin()));

DROP POLICY IF EXISTS admin_can_select_subscribers ON public.newsletter_subscribers;
DROP POLICY IF EXISTS admin_can_delete_subscribers ON public.newsletter_subscribers;
CREATE POLICY admin_can_select_subscribers ON public.newsletter_subscribers
  FOR SELECT TO authenticated USING ((SELECT public.is_admin()));
CREATE POLICY admin_can_delete_subscribers ON public.newsletter_subscribers
  FOR DELETE TO authenticated USING ((SELECT public.is_admin()));

-- Les policies qui n'existent pas dans ce dépôt (campagnes, stockage)
-- ne sont pas touchées. Si l'une contient encore l'adresse en dur, elle
-- est signalée ici : les nouveaux admins n'y auraient pas accès.
DO $$
DECLARE p record;
BEGIN
  FOR p IN SELECT schemaname, tablename, policyname FROM pg_policies
            WHERE coalesce(qual, '') || coalesce(with_check, '') LIKE '%aem.nice.contact%'
  LOOP
    RAISE WARNING 'Adresse admin encore en dur : %.% / %', p.schemaname, p.tablename, p.policyname;
  END LOOP;
END $$;
