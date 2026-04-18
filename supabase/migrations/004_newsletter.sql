-- ============================================================
-- Newsletter subscribers table
-- ============================================================
-- Simple email list for the footer newsletter opt-in. No names,
-- no tracking — just the email and when they signed up.
--
-- RGPD notes:
--   • Email collected with explicit opt-in (form submission)
--   • Right to erasure: admins can DELETE via the dashboard
--   • Unsubscribe: user emails contact@ and we delete the row
-- ============================================================

-- Case-insensitive text for emails (so "A@b.com" == "a@b.com")
create extension if not exists citext;

create table if not exists public.newsletter_subscribers (
  id            uuid primary key default gen_random_uuid(),
  email         citext not null unique,
  created_at    timestamptz not null default now(),
  confirmed     boolean not null default false,
  source        text,        -- e.g. 'footer', 'event', etc.
  locale        text         -- 'fr', 'en', 'ar' (useful for segmenting later)
);

-- Speed up email lookups (unique index already covers this, but be explicit)
create index if not exists newsletter_subscribers_created_at_idx
  on public.newsletter_subscribers (created_at desc);

-- Enable RLS — deny by default
alter table public.newsletter_subscribers enable row level security;

-- 1. Anyone (anon or authenticated) can insert their email
create policy "anyone_can_subscribe"
  on public.newsletter_subscribers
  for insert
  to public
  with check (
    email is not null
    and length(email) < 320  -- RFC 5321 limit
  );

-- 2. Only admins (same whitelist as membership_applications) can read
create policy "admin_can_select_subscribers"
  on public.newsletter_subscribers
  for select
  to authenticated
  using (
    lower(auth.jwt() ->> 'email') in ('aem.nice.contact@gmail.com')
  );

-- 3. Only admins can delete (for unsubscribe requests)
create policy "admin_can_delete_subscribers"
  on public.newsletter_subscribers
  for delete
  to authenticated
  using (
    lower(auth.jwt() ->> 'email') in ('aem.nice.contact@gmail.com')
  );

-- Note: No UPDATE policy — we don't need to change existing rows.
-- If a user resubmits the same email, the unique constraint will raise
-- a conflict and the app can treat that as "already subscribed".
