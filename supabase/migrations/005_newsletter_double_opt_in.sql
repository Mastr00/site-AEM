-- ============================================================
-- Newsletter : double opt-in RGPD
-- ============================================================
-- Ajoute un token de confirmation à la table newsletter_subscribers.
--   - confirmation_token : UUID généré à l'inscription
--   - confirmed_at       : timestamp de la confirmation (null tant que non confirmé)
--
-- Flow :
--   1. L'utilisateur soumet son email dans le footer.
--   2. On insère une ligne avec confirmed=false et un token UUID.
--   3. Une Edge Function envoie un mail avec le lien :
--        https://site.tld/newsletter/confirm?token=<uuid>
--   4. L'utilisateur clique → appel de l'Edge Function `confirm-newsletter`
--      qui met confirmed=true et remplit confirmed_at.
--   5. Les tokens non confirmés après 48h peuvent être purgés
--      (à faire via une Postgres cron job, optionnel).
--
-- La lecture des tokens (SELECT) reste interdite aux non-admins pour ne
-- pas qu'un bot puisse énumérer les tokens en attente. Seul le service-role
-- (côté Edge Function) peut les lire et les valider.
-- ============================================================

alter table public.newsletter_subscribers
  add column if not exists confirmation_token uuid unique default gen_random_uuid(),
  add column if not exists confirmed_at timestamptz;

-- Backfill : les abonnés existants n'ont pas de token. On les considère
-- comme "déjà confirmés" (confirmed=true + confirmed_at=now) pour ne pas
-- les embêter rétroactivement.
update public.newsletter_subscribers
  set confirmed = true,
      confirmed_at = coalesce(confirmed_at, created_at)
  where confirmed_at is null and confirmation_token is null;

-- Index sur le token pour les lookups rapides depuis l'Edge Function
create index if not exists newsletter_subscribers_token_idx
  on public.newsletter_subscribers (confirmation_token)
  where confirmation_token is not null;

-- Optionnel : purger les opt-in non confirmés après 48h.
-- À activer via pg_cron une fois que l'extension est disponible :
--
--   select cron.schedule(
--     'purge-unconfirmed-newsletter',
--     '0 3 * * *',
--     $$ delete from public.newsletter_subscribers
--        where confirmed = false
--          and created_at < now() - interval '48 hours' $$
--   );

-- Note : on NE touche PAS aux policies RLS existantes.
-- La confirmation se fait côté Edge Function avec le service-role key,
-- donc pas besoin d'ouvrir UPDATE au public.
