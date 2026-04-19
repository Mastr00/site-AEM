-- ============================================================
--  Migration 007 : app_settings + salt de rate limit
-- ============================================================
--  Table de settings applicatifs accessible uniquement via
--  service_role (RLS deny-all + aucune policy).
--  Contient le salt du rate limit IP : utilisé par les Edge
--  Functions si la variable d'env RATE_LIMIT_SALT n'est pas posée.
--
--  Pour renforcer : crée un secret Supabase RATE_LIMIT_SALT=<autre_valeur>
--  via le dashboard. Les Edge Functions préfèrent l'env var au DB fallback.
-- ============================================================

create table if not exists public.app_settings (
  key        text primary key,
  value      text not null,
  updated_at timestamptz not null default now()
);

alter table public.app_settings enable row level security;
-- Aucune policy → deny-all pour anon/authenticated. Seul service_role passe.

-- Salt aléatoire posé à la création (généré via crypto.randomBytes(32)).
-- Si vous régénérez, les IP hashées du passé deviennent incomparables —
-- effet de bord : le rate limit repart à zéro, ce qui est OK.
insert into public.app_settings (key, value)
  values ('rate_limit_salt', '25ade9d5bc47d367821d0973a0d39d878611198d9b3e94599888e822caac59e0')
  on conflict (key) do nothing;

-- Helper appelé en RPC par les Edge Functions.
create or replace function public.get_app_setting(p_key text)
returns text
language sql
security definer
set search_path = public
as $$
  select value from public.app_settings where key = p_key limit 1;
$$;
