-- ============================================================
--  Migration 012 : Policies deny-all explicites
-- ============================================================
-- app_settings et rate_limit_events ont RLS activé mais aucune
-- policy. Comportement actuel correct (deny-all par défaut), mais
-- on rend l'intention explicite via des policies "false".
-- service_role bypasse RLS, donc les Edge Functions continuent.
-- ============================================================

CREATE POLICY app_settings_no_anon
  ON public.app_settings
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);

CREATE POLICY rate_limit_events_no_anon
  ON public.rate_limit_events
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);
