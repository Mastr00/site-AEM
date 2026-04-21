// ============================================================
//  Edge Function : newsletter-confirm
// ============================================================
//  Appelée par la page /newsletter/confirm?token=<uuid>.
//  Cherche le token dans la table, met confirmed=true et
//  confirmed_at=now(). Répond { ok: true, email } ou une erreur.
//
//  Déployée avec verify_jwt=false : la sécurité repose entièrement
//  sur le token UUID (36 caractères aléatoires, inguessable). Le JWT
//  par-dessus n'ajoutait rien de plus, et il cassait avec les nouvelles
//  clés publiables Supabase (format sb_publishable_*, pas un JWT).
// ============================================================

// @ts-ignore
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
// @ts-ignore
import { serve } from 'https://deno.land/std@0.220.0/http/server.ts';

// CORS : on autorise les headers que le SDK Supabase envoie automatiquement
// (x-client-info, apikey) sinon le preflight OPTIONS échoue côté browser.
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type, x-client-info, apikey',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS });
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405, headers: CORS_HEADERS });
  }

  try {
    const { token } = await req.json();
    if (!token || typeof token !== 'string' || !UUID_RE.test(token)) {
      return new Response(JSON.stringify({ error: 'invalid_token' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    // @ts-ignore
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    // @ts-ignore
    const SERVICE_ROLE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!SUPABASE_URL || !SERVICE_ROLE) {
      return new Response(JSON.stringify({ error: 'not_configured' }), {
        status: 500,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const db = createClient(SUPABASE_URL, SERVICE_ROLE);

    // Cherche le token
    const { data: existing, error: findErr } = await db
      .from('newsletter_subscribers')
      .select('id, email, confirmed')
      .eq('confirmation_token', token)
      .single();

    if (findErr || !existing) {
      return new Response(JSON.stringify({ error: 'token_not_found' }), {
        status: 404,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    if (existing.confirmed) {
      // Idempotent — on renvoie OK même si déjà confirmé
      return new Response(
        JSON.stringify({ ok: true, email: existing.email, alreadyConfirmed: true }),
        { headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
      );
    }

    const { error: updateErr } = await db
      .from('newsletter_subscribers')
      .update({ confirmed: true, confirmed_at: new Date().toISOString() })
      .eq('id', existing.id);

    if (updateErr) {
      console.error('[confirm] update failed', updateErr);
      return new Response(JSON.stringify({ error: 'update_failed' }), {
        status: 500,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ ok: true, email: existing.email }), {
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[confirm] fatal', err);
    return new Response(JSON.stringify({ error: 'internal' }), {
      status: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }
});
