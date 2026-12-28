-- ============================================================
--  Migration 011 : Revoke RPC access on internal functions
-- ============================================================
-- Les fonctions SECURITY DEFINER ne doivent JAMAIS être appelables
-- via /rest/v1/rpc par anon ou authenticated lorsqu'elles sont
-- destinées aux Edge Functions (service_role).
-- ============================================================

-- check_rate_limit : appelée uniquement depuis Edge Functions
REVOKE EXECUTE ON FUNCTION public.check_rate_limit(text, text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_rate_limit(text, text, integer, integer) TO service_role;

-- get_app_setting : appelée uniquement depuis Edge Functions
REVOKE EXECUTE ON FUNCTION public.get_app_setting(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_app_setting(text) TO service_role;

-- next_invoice_number : appelée par admin authentifié uniquement
REVOKE EXECUTE ON FUNCTION public.next_invoice_number(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.next_invoice_number(integer) TO authenticated, service_role;

-- is_admin() laissé accessible : il retourne false pour les non-admins
-- (pas de fuite) et est utilisé par des policies RLS de role `public`
-- qui exigent que anon puisse l'exécuter pour l'évaluation.
