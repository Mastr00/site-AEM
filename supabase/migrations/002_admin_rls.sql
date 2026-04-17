-- ============================================================
-- Admin Row-Level-Security for membership_applications
-- ============================================================
-- Run this in the Supabase SQL editor AFTER the initial table
-- migration. It does three things:
--   1. Extend the insert policy so signed-in admins can also
--      submit on behalf of a prospect (optional but handy)
--   2. Allow authenticated users with an allow-listed email to
--      SELECT applications (read-only dashboard)
--   3. Allow those admins to UPDATE the status / notes
-- No DELETE policy — we archive instead of deleting (RGPD).
-- ============================================================

-- 1. Rewrite insert policy to cover both anon AND authenticated
drop policy if exists "anon_can_submit_application" on public.membership_applications;

create policy "anyone_can_submit_application"
  on public.membership_applications
  for insert
  to public
  with check (consent_privacy = true);

-- 2. Admin SELECT — whitelist via email stored in the JWT
create policy "admin_can_select"
  on public.membership_applications
  for select
  to authenticated
  using (
    lower(auth.jwt() ->> 'email') in ('aem.nice.contact@gmail.com')
  );

-- 3. Admin UPDATE — same whitelist, can change status/notes only in practice
create policy "admin_can_update"
  on public.membership_applications
  for update
  to authenticated
  using (
    lower(auth.jwt() ->> 'email') in ('aem.nice.contact@gmail.com')
  )
  with check (
    lower(auth.jwt() ->> 'email') in ('aem.nice.contact@gmail.com')
  );

-- To add another admin later, update the list inside the `using`/`with check`
-- clauses of the two policies above. Example:
--   lower(auth.jwt() ->> 'email') in (
--     'aem.nice.contact@gmail.com',
--     'tresorier@example.com'
--   )
