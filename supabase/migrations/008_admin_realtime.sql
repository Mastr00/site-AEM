-- ============================================================
-- Migration 008 : Realtime + admin notes history
-- ============================================================
-- 1. Active la réplication temps-réel sur les deux tables admin
--    (membership_applications, newsletter_subscribers) pour que
--    le dashboard puisse afficher des notifications en direct
--    quand une nouvelle candidature ou un nouvel abonné arrive.
--
-- 2. Documente l'usage de la colonne `notes` côté admin :
--    désormais stockée en JSON (tableau d'entrées horodatées).
--    Pas de migration de données : les anciennes notes en texte
--    brut sont parsées en fallback côté client.
-- ============================================================

-- Realtime publication : ajoute les deux tables admin
-- (idempotent : on guard avec un DO bloc pour éviter "already member")
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'membership_applications'
  ) then
    alter publication supabase_realtime add table public.membership_applications;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'newsletter_subscribers'
  ) then
    alter publication supabase_realtime add table public.newsletter_subscribers;
  end if;
end $$;

-- Doc inline pour l'évolution du champ notes
comment on column public.membership_applications.notes is
  'Notes admin internes. Format moderne : JSON-stringified array d''entries '
  '[{text, ts, author}]. Format legacy : texte brut (parsé en fallback). '
  'Géré côté client dans pages/Admin.jsx via parseNotes/appendNote.';
