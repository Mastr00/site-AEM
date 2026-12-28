-- ============================================================
--  Migration 016 : Default privileges lockdown
-- ============================================================
-- Mirroir du comportement par défaut Supabase prévu le 30/10/2026 :
-- les nouvelles tables/fonctions/séquences créées dans `public`
-- ne seront plus auto-grantées à anon/authenticated. Il faudra
-- un GRANT explicite pour exposer une nouvelle table.
--
-- Les tables EXISTANTES gardent leurs grants — aucun impact.
--
-- Pour exposer une future nouvelle table côté client :
--   GRANT SELECT, INSERT, UPDATE, DELETE ON public.ma_table TO authenticated;
--   GRANT SELECT ON public.ma_table TO anon;
-- (et n'oublie pas RLS + policies)
--
-- service_role conserve son accès via les grants par défaut Supabase
-- (Edge Functions, bypass RLS de toute façon).
-- ============================================================

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE ALL ON FUNCTIONS FROM anon, authenticated;
