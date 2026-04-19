// ============================================================
//  Edge Function : newsletter-subscribe
// ============================================================
//  Unique point d'entrée pour s'inscrire à la newsletter.
//  Depuis la migration 006, `newsletter_subscribers` n'accepte
//  plus d'INSERT public → seul cet endpoint (service_role) peut écrire.
//
//  Flow :
//    1. Valide le body (email, locale, source)
//    2. Rate limit par IP hashée (3/min, 10/h)
//    3. INSERT (confirmed=false, token généré par default)
//    4. Chaine sur `newsletter-confirm-send` pour envoyer l'email
//
//  Déployée avec verify_jwt=false : la publishable key envoyée par
//  supabase-js n'est pas un JWT, donc verify_jwt ne peut rien valider.
//  Les défenses (honeypot, rate-limit IP, validation, kill-switch) sont
//  dans le code et suffisent à protéger l'endpoint public.
//
//  Secrets (optionnels — fallback app_settings si absents) :
//    - SUPABASE_URL (auto)
//    - SUPABASE_SERVICE_ROLE_KEY (auto)
//    - RATE_LIMIT_SALT (sinon lu depuis app_settings.rate_limit_salt)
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

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });

const EMAIL_RE = /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/;
const ALLOWED_LOCALES = new Set(['fr', 'en', 'ar']);
const ALLOWED_SOURCES = new Set(['footer', 'event', 'popup', 'join']);

const clientIp = (req: Request): string => {
  const xff = req.headers.get('x-forwarded-for') ?? '';
  const ip = xff.split(',')[0]?.trim() || req.headers.get('cf-connecting-ip') || 'unknown';
  return ip.slice(0, 64);
};

async function hashIp(ip: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(ip + '|' + salt);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 32);
}

let cachedSalt: string | null = null;
async function getSalt(db: any): Promise<string> {
  // @ts-ignore
  const envSalt = Deno.env.get('RATE_LIMIT_SALT');
  if (envSalt) return envSalt;
  if (cachedSalt) return cachedSalt;
  const { data, error } = await db.rpc('get_app_setting', { p_key: 'rate_limit_salt' });
  if (error || !data) {
    console.error('[newsletter-subscribe] salt lookup failed', error);
    return 'fallback-insecure-change-me';
  }
  cachedSalt = String(data);
  return cachedSalt;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  try {
    // @ts-ignore
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    // @ts-ignore
    const SERVICE_ROLE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!SUPABASE_URL || !SERVICE_ROLE) return json({ error: 'server_misconfigured' }, 500);

    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return json({ error: 'invalid_json' }, 400);
    }

    if (typeof body.website === 'string' && body.website.trim() !== '') {
      console.warn('[newsletter-subscribe] honeypot triggered');
      return json({ ok: true }, 200);
    }

    const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!rawEmail || rawEmail.length < 6 || rawEmail.length > 254 || !EMAIL_RE.test(rawEmail)) {
      return json({ error: 'invalid_email' }, 400);
    }

    const locale = ALLOWED_LOCALES.has(String(body.locale)) ? String(body.locale) : 'fr';
    const source = ALLOWED_SOURCES.has(String(body.source)) ? String(body.source) : 'footer';

    const db = createClient(SUPABASE_URL, SERVICE_ROLE);
    const salt = await getSalt(db);
    const ip = clientIp(req);
    const ipHash = await hashIp(ip, salt);

    const { data: rlOk, error: rlErr } = await db.rpc('check_rate_limit', {
      p_kind: 'newsletter',
      p_ip_hash: ipHash,
      p_per_minute: 3,
      p_per_hour: 10,
    });

    if (rlErr) {
      console.error('[newsletter-subscribe] rate_limit rpc failed', rlErr);
    } else if (rlOk === false) {
      console.warn('[newsletter-subscribe] rate limit hit for', ipHash.slice(0, 8));
      return json({ error: 'rate_limit_exceeded' }, 429);
    }

    const { error: insertErr } = await db.from('newsletter_subscribers').insert({
      email: rawEmail, locale, source,
    });

    if (insertErr) {
      if (insertErr.code === '23505') {
        return json({ ok: true, already: true }, 200);
      }
      if (String(insertErr.message || '').includes('global_insert_cap')) {
        return json({ error: 'temporarily_unavailable' }, 503);
      }
      console.error('[newsletter-subscribe] insert failed', insertErr);
      return json({ error: 'insert_failed' }, 500);
    }

    // Fire-and-forget : déclenche l'email de confirmation via newsletter-confirm-send.
    // L'endpoint cible tourne en verify_jwt=false + shared secret, donc on envoie
    // le secret dans X-Internal-Secret (lu depuis app_settings).
    try {
      const { data: internalSecret } = await db.rpc('get_app_setting', {
        p_key: 'internal_call_secret',
      });
      const confirmUrl = `${SUPABASE_URL}/functions/v1/newsletter-confirm-send`;
      fetch(confirmUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Internal-Secret': String(internalSecret || ''),
        },
        body: JSON.stringify({ email: rawEmail, locale }),
      }).catch((err) => console.warn('[newsletter-subscribe] confirm-send trigger failed', err));
    } catch (e) {
      console.warn('[newsletter-subscribe] could not trigger confirm-send', e);
    }

    return json({ ok: true }, 200);
  } catch (err) {
    console.error('[newsletter-subscribe] fatal', err);
    return json({ error: 'internal_error' }, 500);
  }
});
