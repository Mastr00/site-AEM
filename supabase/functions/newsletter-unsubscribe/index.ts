// ============================================================
//  Edge Function : newsletter-unsubscribe
// ============================================================
//  Appelée depuis la page /newsletter/unsubscribe?token=<uuid>.
//  Trouve l'abonné par unsubscribe_token et le SUPPRIME (RGPD :
//  on ne conserve pas les désinscrits, pas besoin).
//  Idempotent : retourne ok même si déjà désinscrit.
//
//  verify_jwt=false — la sécurité repose sur le token UUID (36 chars,
//  inguessable). Idem que newsletter-confirm.
// ============================================================

// @ts-ignore
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
// @ts-ignore
import { serve } from 'https://deno.land/std@0.220.0/http/server.ts';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type, x-client-info, apikey',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS });
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: CORS_HEADERS });

  try {
    const { token } = await req.json().catch(() => ({} as any));
    if (!token || typeof token !== 'string' || !UUID_RE.test(token)) {
      return json({ error: 'invalid_token' }, 400);
    }

    // @ts-ignore
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    // @ts-ignore
    const SERVICE_ROLE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!SUPABASE_URL || !SERVICE_ROLE) return json({ error: 'not_configured' }, 500);

    const db = createClient(SUPABASE_URL, SERVICE_ROLE);

    // Recherche (pour récupérer l'email à afficher dans la réponse)
    const { data: existing } = await db
      .from('newsletter_subscribers')
      .select('id, email')
      .eq('unsubscribe_token', token)
      .maybeSingle();

    if (!existing) {
      // Token inconnu OU déjà désinscrit — on reste idempotent (même réponse)
      return json({ ok: true, alreadyRemoved: true });
    }

    // Suppression RGPD (pas juste un flag : on efface)
    const { error: delErr } = await db
      .from('newsletter_subscribers')
      .delete()
      .eq('id', existing.id);

    if (delErr) {
      console.error('[unsubscribe] delete failed', delErr);
      return json({ error: 'delete_failed' }, 500);
    }

    return json({ ok: true, email: existing.email });
  } catch (err) {
    console.error('[unsubscribe] fatal', err);
    return json({ error: 'internal' }, 500);
  }
});
