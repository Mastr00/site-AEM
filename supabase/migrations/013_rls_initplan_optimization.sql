-- ============================================================
--  Migration 013 : Optimisation RLS (auth.jwt re-eval per row)
-- ============================================================
-- auth.jwt() était ré-évalué pour chaque ligne. Le wrapping dans
-- (select ...) permet à Postgres de le mettre en cache par requête.
-- Comportement strictement identique, gain de perf à grande échelle.
-- ============================================================

-- membership_applications
DROP POLICY IF EXISTS admin_can_select ON public.membership_applications;
CREATE POLICY admin_can_select
  ON public.membership_applications
  FOR SELECT
  TO authenticated
  USING (
    lower(((SELECT auth.jwt()) ->> 'email')) = 'aem.nice.contact@gmail.com'
  );

DROP POLICY IF EXISTS admin_can_update ON public.membership_applications;
CREATE POLICY admin_can_update
  ON public.membership_applications
  FOR UPDATE
  TO authenticated
  USING (
    lower(((SELECT auth.jwt()) ->> 'email')) = 'aem.nice.contact@gmail.com'
  )
  WITH CHECK (
    lower(((SELECT auth.jwt()) ->> 'email')) = 'aem.nice.contact@gmail.com'
  );

DROP POLICY IF EXISTS admin_can_delete ON public.membership_applications;
CREATE POLICY admin_can_delete
  ON public.membership_applications
  FOR DELETE
  TO authenticated
  USING (
    lower(((SELECT auth.jwt()) ->> 'email')) = 'aem.nice.contact@gmail.com'
  );

-- newsletter_subscribers
DROP POLICY IF EXISTS admin_can_select_subscribers ON public.newsletter_subscribers;
CREATE POLICY admin_can_select_subscribers
  ON public.newsletter_subscribers
  FOR SELECT
  TO authenticated
  USING (
    lower(((SELECT auth.jwt()) ->> 'email')) = 'aem.nice.contact@gmail.com'
  );

DROP POLICY IF EXISTS admin_can_delete_subscribers ON public.newsletter_subscribers;
CREATE POLICY admin_can_delete_subscribers
  ON public.newsletter_subscribers
  FOR DELETE
  TO authenticated
  USING (
    lower(((SELECT auth.jwt()) ->> 'email')) = 'aem.nice.contact@gmail.com'
  );
