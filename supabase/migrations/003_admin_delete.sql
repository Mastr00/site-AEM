-- ============================================================
-- Admin DELETE policy for membership_applications
-- ============================================================
-- Run this in the Supabase SQL editor AFTER 002_admin_rls.sql.
-- Allows admins (emails in the allow-list) to permanently delete
-- spam / troll / duplicate applications from the database.
--
-- Normal workflow is still "archive" (sets status = 'archived')
-- — delete is for actual garbage only (RGPD: right to erasure).
-- ============================================================

create policy "admin_can_delete"
  on public.membership_applications
  for delete
  to authenticated
  using (
    lower(auth.jwt() ->> 'email') in ('aem.nice.contact@gmail.com')
  );

-- To add another admin later, extend the list:
--   lower(auth.jwt() ->> 'email') in (
--     'aem.nice.contact@gmail.com',
--     'tresorier@example.com'
--   )
