-- ============================================================
--  Migration 014 : Fusion des policies permissives sur events
-- ============================================================
-- events_admin_all (FOR ALL) chevauchait events_public_read_published
-- (FOR SELECT) → multiple_permissive_policies warning.
-- Solution : SELECT unifié + écritures admin séparées.
-- ============================================================

DROP POLICY IF EXISTS events_admin_all ON public.events;
DROP POLICY IF EXISTS events_public_read_published ON public.events;

-- Lecture : publié pour tous, n'importe quoi pour admin
CREATE POLICY events_select
  ON public.events
  FOR SELECT
  TO public
  USING (
    published = true OR public.is_admin()
  );

-- Écritures : admin uniquement
CREATE POLICY events_admin_insert
  ON public.events
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY events_admin_update
  ON public.events
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY events_admin_delete
  ON public.events
  FOR DELETE
  TO authenticated
  USING (public.is_admin());
