-- ============================================================
--  Migration 009 : Invoices
--  ----------------------------------------------------------
--  Table de factures + numérotation séquentielle atomique
--  conforme à la réglementation française (pas de trous dans
--  la séquence, format AEM-YYYY-NNNN, réinit par année).
--
--  L'unicité du numéro est garantie par :
--    1) Un advisory lock côté Postgres (sérialise les
--       attributions même en cas de transactions concurrentes)
--    2) Une contrainte UNIQUE sur invoice_number en backup
--
--  RLS admin-only via la fonction is_admin() définie à la
--  migration events_table_and_storage.
-- ============================================================

-- Table compteur (une ligne par année)
CREATE TABLE IF NOT EXISTS public.invoice_counters (
  year int PRIMARY KEY,
  last_number int NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Table principale
CREATE TABLE IF NOT EXISTS public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number text NOT NULL UNIQUE, -- ex: AEM-2026-0001
  issue_date date NOT NULL DEFAULT current_date,
  due_date date,

  -- Client
  client_name text NOT NULL CHECK (char_length(client_name) BETWEEN 1 AND 200),
  client_email text,
  client_address text NOT NULL CHECK (char_length(client_address) BETWEEN 1 AND 500),
  client_siret text, -- NULL = particulier, sinon société

  -- Lignes : [{description, quantity, unit_price_cents}]
  -- (TVA non applicable art. 293 B CGI → pas de taux par ligne)
  line_items jsonb NOT NULL DEFAULT '[]'::jsonb,

  -- Totaux figés en centimes (snapshot au moment de la création/édition)
  subtotal_cents int NOT NULL DEFAULT 0 CHECK (subtotal_cents >= 0),
  total_cents int NOT NULL DEFAULT 0 CHECK (total_cents >= 0),

  notes text, -- conditions de paiement, mentions libres
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','sent','paid','cancelled')),

  paid_at timestamptz,
  cancelled_at timestamptz,

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by text
);

CREATE INDEX IF NOT EXISTS invoices_status_idx ON public.invoices(status);
CREATE INDEX IF NOT EXISTS invoices_issue_date_idx ON public.invoices(issue_date DESC);
CREATE INDEX IF NOT EXISTS invoices_invoice_number_idx ON public.invoices(invoice_number);

-- Trigger updated_at (réutilise set_updated_at créé pour events)
DROP TRIGGER IF EXISTS invoices_set_updated_at ON public.invoices;
CREATE TRIGGER invoices_set_updated_at
  BEFORE UPDATE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
--  Fonction next_invoice_number : atomique, sans trou
-- ============================================================
CREATE OR REPLACE FUNCTION public.next_invoice_number(target_year int DEFAULT NULL)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  yr int := COALESCE(target_year, EXTRACT(YEAR FROM current_date)::int);
  next_num int;
BEGIN
  -- Vérif droits : seul l'admin peut consommer un numéro
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;

  -- Advisory lock par année (sérialise les appels concurrents).
  -- Le lock est libéré automatiquement à la fin de la transaction.
  PERFORM pg_advisory_xact_lock(hashtext('invoice_counter_' || yr::text));

  -- UPSERT atomique : insert si pas de ligne, sinon increment
  INSERT INTO public.invoice_counters (year, last_number)
  VALUES (yr, 1)
  ON CONFLICT (year) DO UPDATE
    SET last_number = invoice_counters.last_number + 1,
        updated_at = now()
  RETURNING last_number INTO next_num;

  RETURN 'AEM-' || yr::text || '-' || LPAD(next_num::text, 4, '0');
END;
$$;

-- ============================================================
--  RLS : admin only
-- ============================================================
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_counters ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS invoices_admin_all ON public.invoices;
CREATE POLICY invoices_admin_all ON public.invoices
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS invoice_counters_admin_select ON public.invoice_counters;
CREATE POLICY invoice_counters_admin_select ON public.invoice_counters
  FOR SELECT TO authenticated
  USING (public.is_admin());
-- Pas de policy INSERT/UPDATE : seule la fonction next_invoice_number()
-- (SECURITY DEFINER) peut écrire dans invoice_counters.

-- Permettre à l'admin authentifié d'appeler la fonction
GRANT EXECUTE ON FUNCTION public.next_invoice_number(int) TO authenticated;

-- Realtime : pour que le dashboard se rafraîchisse en live
ALTER PUBLICATION supabase_realtime ADD TABLE public.invoices;
