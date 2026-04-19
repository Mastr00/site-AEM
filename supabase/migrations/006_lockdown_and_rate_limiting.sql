-- ============================================================
--  Migration 006 : Lockdown INSERT publics + rate limiting
-- ============================================================
--  Objectif : empêcher qu'un attaquant utilise la clé anon pour
--  spammer la base via curl/Postman (en contournant le frontend).
--
--  Stratégie :
--    1. SUPPRIMER les policies INSERT publiques sur les 2 tables
--       sensibles. Plus aucun INSERT possible avec la clé anon.
--    2. Toute insertion passe désormais par une Edge Function
--       (membership-submit / newsletter-subscribe) qui utilise le
--       service_role et applique rate limiting + validation.
--    3. Ajout d'une table `rate_limit_events` pour tracker les
--       soumissions par IP-hash (anonymisé).
--    4. Contraintes format strictes (email, lengths, locale).
--    5. Kill-switch global : trigger qui rejette tout INSERT si
--       > 100 inscriptions dans l'heure globale (anti-flood).
--
--  Après cette migration, les appels directs :
--    curl -X POST /rest/v1/membership_applications ...  → 403 ❌
--    curl -X POST /rest/v1/newsletter_subscribers  ...  → 403 ❌
--  Seuls les appels aux Edge Functions passent.
-- ============================================================

-- ------------------------------------------------------------
-- 1. RETRAIT DES POLICIES INSERT PUBLIQUES
-- ------------------------------------------------------------

-- membership_applications : plus d'INSERT direct
drop policy if exists "anyone_can_submit_application" on public.membership_applications;
drop policy if exists "anon_can_submit_application"   on public.membership_applications;

-- newsletter_subscribers : plus d'INSERT direct
drop policy if exists "anyone_can_subscribe" on public.newsletter_subscribers;

-- Note : on GARDE les policies SELECT/UPDATE/DELETE admin existantes.
-- Le service_role bypasse de toute façon la RLS, donc les Edge Functions
-- fonctionnent même sans policy INSERT explicite.

-- ------------------------------------------------------------
-- 2. CONTRAINTES FORMAT STRICTES (défense en profondeur)
-- ------------------------------------------------------------
-- Même si les Edge Functions valident, on double-verrouille côté DB.
-- Un attaquant qui compromettrait l'Edge Function tomberait encore là-dessus.

-- Newsletter : email format RFC-simple, length sane, locale limitée
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'newsletter_email_format' and conrelid = 'public.newsletter_subscribers'::regclass
  ) then
    alter table public.newsletter_subscribers
      add constraint newsletter_email_format
      check (
        length(email::text) between 6 and 254
        and email::text ~ '^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$'
      );
  end if;
end$$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'newsletter_locale_valid' and conrelid = 'public.newsletter_subscribers'::regclass
  ) then
    alter table public.newsletter_subscribers
      add constraint newsletter_locale_valid
      check (locale is null or locale in ('fr','en','ar'));
  end if;
end$$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'newsletter_source_valid' and conrelid = 'public.newsletter_subscribers'::regclass
  ) then
    alter table public.newsletter_subscribers
      add constraint newsletter_source_valid
      check (source is null or length(source) <= 64);
  end if;
end$$;

-- membership_applications : guards sur les longueurs (en plus du check motivation existant)
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'member_email_format' and conrelid = 'public.membership_applications'::regclass
  ) then
    alter table public.membership_applications
      add constraint member_email_format
      check (
        length(email) between 6 and 254
        and email ~ '^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$'
      );
  end if;
end$$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'member_name_lengths' and conrelid = 'public.membership_applications'::regclass
  ) then
    alter table public.membership_applications
      add constraint member_name_lengths
      check (
        length(first_name) between 1 and 100
        and length(last_name)  between 1 and 100
      );
  end if;
end$$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'member_locale_valid' and conrelid = 'public.membership_applications'::regclass
  ) then
    alter table public.membership_applications
      add constraint member_locale_valid
      check (locale is null or locale in ('fr','en','ar'));
  end if;
end$$;

-- ------------------------------------------------------------
-- 3. TABLE DE RATE LIMITING
-- ------------------------------------------------------------
-- Tracking par IP hashée (anonymisée RGPD). Les Edge Functions
-- y écrivent avant chaque INSERT et vérifient les totaux récents.
--
-- ip_hash = sha256(ip || secret) — impossible à reverser.
-- ------------------------------------------------------------

create table if not exists public.rate_limit_events (
  id          bigserial primary key,
  kind        text not null,        -- 'newsletter' | 'membership' | ...
  ip_hash     text not null,        -- sha256 tronqué, pas d'IP brute
  created_at  timestamptz not null default now()
);

create index if not exists rate_limit_lookup_idx
  on public.rate_limit_events (kind, ip_hash, created_at desc);

create index if not exists rate_limit_purge_idx
  on public.rate_limit_events (created_at);

-- RLS : personne ne peut rien lire/écrire hors service_role (qui bypasse).
alter table public.rate_limit_events enable row level security;
-- Aucune policy → tout est refusé pour anon/authenticated. Seul service_role passe.

-- ------------------------------------------------------------
-- 4. HELPERS : rate limit checker + auto-purge
-- ------------------------------------------------------------
-- Fonction utilitaire appelée depuis les Edge Functions.
-- Retourne true si OK (pas rate-limited), false si bloqué.
-- ------------------------------------------------------------

create or replace function public.check_rate_limit(
  p_kind       text,
  p_ip_hash    text,
  p_per_minute int default 3,   -- max N requêtes / minute
  p_per_hour   int default 20   -- max N requêtes / heure
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  count_1m int;
  count_1h int;
begin
  -- Purge opportuniste (lazy) : supprime ~1% des anciennes lignes à chaque appel
  if random() < 0.01 then
    delete from public.rate_limit_events
    where created_at < now() - interval '24 hours';
  end if;

  select count(*) into count_1m
    from public.rate_limit_events
   where kind = p_kind
     and ip_hash = p_ip_hash
     and created_at > now() - interval '1 minute';

  if count_1m >= p_per_minute then
    return false;
  end if;

  select count(*) into count_1h
    from public.rate_limit_events
   where kind = p_kind
     and ip_hash = p_ip_hash
     and created_at > now() - interval '1 hour';

  if count_1h >= p_per_hour then
    return false;
  end if;

  insert into public.rate_limit_events (kind, ip_hash) values (p_kind, p_ip_hash);
  return true;
end$$;

-- ------------------------------------------------------------
-- 5. KILL-SWITCH GLOBAL (défense finale)
-- ------------------------------------------------------------
-- Trigger qui rejette tout INSERT (même via service_role) si la
-- table reçoit plus de X lignes / heure. Protège contre un scénario
-- catastrophe où l'Edge Function serait compromise.
--
-- Seuils calibrés pour une asso étudiante (~100 membres / an). Si
-- légitimement on grossit, on ajuste. Mieux vaut un seuil bas qui
-- protège que pas de seuil du tout.
-- ------------------------------------------------------------

create or replace function public.enforce_global_insert_cap()
returns trigger
language plpgsql
as $$
declare
  recent_count int;
  cap int;
begin
  if TG_TABLE_NAME = 'newsletter_subscribers' then
    cap := 100;   -- max 100 inscriptions newsletter / heure (globalement)
  elsif TG_TABLE_NAME = 'membership_applications' then
    cap := 30;    -- max 30 adhésions / heure (totalement dingue déjà)
  else
    cap := 200;
  end if;

  execute format(
    'select count(*) from public.%I where created_at > now() - interval ''1 hour''',
    TG_TABLE_NAME
  ) into recent_count;

  if recent_count >= cap then
    raise exception 'global_insert_cap_exceeded: % for %', recent_count, TG_TABLE_NAME
      using errcode = 'check_violation';
  end if;

  return NEW;
end$$;

drop trigger if exists tr_newsletter_global_cap on public.newsletter_subscribers;
create trigger tr_newsletter_global_cap
  before insert on public.newsletter_subscribers
  for each row execute function public.enforce_global_insert_cap();

drop trigger if exists tr_membership_global_cap on public.membership_applications;
create trigger tr_membership_global_cap
  before insert on public.membership_applications
  for each row execute function public.enforce_global_insert_cap();

-- ------------------------------------------------------------
-- FIN — État final
-- ------------------------------------------------------------
--  ✓ INSERT direct avec clé anon → refusé (RLS deny-by-default)
--  ✓ INSERT via Edge Function + service_role → OK
--  ✓ Rate limit par IP (3/min, 20/h) via rate_limit_events
--  ✓ Kill-switch global (30 adhésions/h, 100 newsletters/h)
--  ✓ Contraintes format (email strict, lengths, locale)
--  ✓ IPs hashées, pas stockées en clair (RGPD)
-- ------------------------------------------------------------
