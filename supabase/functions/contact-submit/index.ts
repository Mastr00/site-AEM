// ============================================================
//  Edge Function : contact-submit
//  Enregistre les messages du formulaire de contact pour l'espace admin.
//  L'alerte par email reste assurée par Formspree, côté site.
//  Déployée avec verify_jwt=false, comme membership-submit.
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

const EMAIL_RE = /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/;
const ALLOWED_LOCALES = new Set(['fr', 'en', 'ar']);

function str(v: unknown, min = 0, max = 1_000_000): string | null {
  if (typeof v !== 'string') return null;
  const s = v.trim();
  if (s.length < min || s.length > max) return null;
  return s;
}

// Cache du salt pendant la durée de vie de l'instance d'Edge Function.
let cachedSalt: string | null = null;
async function getSalt(db: any): Promise<string> {
  // @ts-ignore
  const envSalt = Deno.env.get('RATE_LIMIT_SALT');
  if (envSalt) return envSalt;
  if (cachedSalt) return cachedSalt;
  const { data, error } = await db.rpc('get_app_setting', { p_key: 'rate_limit_salt' });
  if (error || !data) {
    console.error('[contact-submit] salt lookup failed', error);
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

    if (!SUPABASE_URL || !SERVICE_ROLE) {
      return json({ error: 'server_misconfigured' }, 500);
    }

    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return json({ error: 'invalid_json' }, 400);
    }

    // Honeypot serveur
    if (typeof body.website === 'string' && body.website.trim() !== '') {
      console.warn('[contact-submit] honeypot triggered');
      return json({ ok: true, queued: true }, 200);
    }

    // Timer serveur (3s mini depuis le montage côté client)
    const elapsed = Number(body.elapsed_ms) || 0;
    if (elapsed > 0 && elapsed < 3000) {
      console.warn('[contact-submit] too fast:', elapsed, 'ms');
      return json({ ok: true, queued: true }, 200);
    }

    const first_name = str(body.first_name, 1, 100);
    const last_name = str(body.last_name, 1, 100);
    const email = str(body.email, 6, 254)?.toLowerCase() ?? null;
    const message = str(body.message, 1, 5000);
    if (!first_name || !last_name || !email || !message) {
      return json({ error: 'missing_required_fields' }, 400);
    }
    if (!EMAIL_RE.test(email)) return json({ error: 'invalid_email' }, 400);
    const locale = ALLOWED_LOCALES.has(String(body.locale)) ? String(body.locale) : 'fr';

    // Rate limit par IP hashée
    const db = createClient(SUPABASE_URL, SERVICE_ROLE);
    const salt = await getSalt(db);
    const ip = clientIp(req);
    const ipHash = await hashIp(ip, salt);

    const { data: rlOk, error: rlErr } = await db.rpc('check_rate_limit', {
      p_kind: 'contact',
      p_ip_hash: ipHash,
      p_per_minute: 2,
      p_per_hour: 10,
    });

    if (rlErr) {
      console.error('[contact-submit] rate_limit rpc failed', rlErr);
    } else if (rlOk === false) {
      console.warn('[contact-submit] rate limit hit for ip_hash', ipHash.slice(0, 8));
      return json({ error: 'rate_limit_exceeded' }, 429);
    }

    const { error: insertErr } = await db.from('contact_messages')
      .insert({ first_name, last_name, email, message, locale });
    if (insertErr) {
      console.error('[contact-submit] insert failed', insertErr);
      return json({ error: 'insert_failed' }, 500);
    }

    return json({ ok: true }, 200);
  } catch (err) {
    console.error('[contact-submit] fatal', err);
    return json({ error: 'internal_error' }, 500);
  }
});
