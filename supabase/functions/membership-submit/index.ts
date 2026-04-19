// ============================================================
//  Edge Function : membership-submit
// ============================================================
//  Unique point d'entrée pour soumettre une candidature AEM.
//  Depuis la migration 006, la table `membership_applications`
//  n'accepte plus d'INSERT public → seul cet endpoint (via
//  service_role) peut écrire.
//
//  Déployée avec verify_jwt=false : la publishable key envoyée par
//  supabase-js n'est pas un JWT, donc verify_jwt ne peut rien valider.
//  Les défenses ci-dessous (dans le code) suffisent.
//
//  Défenses appliquées ici :
//    1. CORS
//    2. Honeypot serveur (champ `website` rempli → 200 OK silencieux)
//    3. Timer serveur (`elapsed_ms` < 3000 → 200 OK silencieux)
//    4. Rate limit par IP hashée : 2/min + 5/h (fonction DB)
//    5. Validation typée de tous les champs
//    6. Kill-switch global (trigger DB : 30 adhésions/h max)
//
//  Secrets (optionnels — fallback vers app_settings si absents) :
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
const ALLOWED_LEVELS = new Set(['l1', 'l2', 'l3', 'm1', 'm2', 'phd', 'other']);
const ALLOWED_REFERRAL = new Set(['instagram', 'word', 'friend', 'university', 'search', 'other']);
const ALLOWED_LOCALES = new Set(['fr', 'en', 'ar']);

function str(v: unknown, min = 0, max = 1_000_000): string | null {
  if (typeof v !== 'string') return null;
  const s = v.trim();
  if (s.length < min || s.length > max) return null;
  return s;
}

function optStr(v: unknown, max: number): string | null {
  if (v === undefined || v === null || v === '') return null;
  return str(v, 0, max);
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
    console.error('[membership-submit] salt lookup failed', error);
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
      console.warn('[membership-submit] honeypot triggered');
      return json({ ok: true, queued: true }, 200);
    }

    // Timer serveur (3s mini depuis le montage côté client)
    const elapsed = Number(body.elapsed_ms) || 0;
    if (elapsed > 0 && elapsed < 3000) {
      console.warn('[membership-submit] too fast:', elapsed, 'ms');
      return json({ ok: true, queued: true }, 200);
    }

    // Validation typée
    const first_name = str(body.first_name, 1, 100);
    const last_name = str(body.last_name, 1, 100);
    const email = str(body.email, 6, 254)?.toLowerCase() ?? null;
    const institution = str(body.institution, 1, 200);
    const study_level = str(body.study_level, 1, 20);
    const motivation = str(body.motivation, 10, 2000);
    const consent_privacy = body.consent_privacy === true;

    if (!first_name || !last_name || !email || !institution || !study_level || !motivation) {
      return json({ error: 'missing_required_fields' }, 400);
    }
    if (!EMAIL_RE.test(email)) return json({ error: 'invalid_email' }, 400);
    if (!ALLOWED_LEVELS.has(study_level)) return json({ error: 'invalid_study_level' }, 400);
    if (!consent_privacy) return json({ error: 'consent_required' }, 400);

    const phone = optStr(body.phone, 40);
    const field_of_study = optStr(body.field_of_study, 200);
    const city = optStr(body.city, 100);
    const referral_source = body.referral_source
      ? (ALLOWED_REFERRAL.has(String(body.referral_source)) ? String(body.referral_source) : null)
      : null;
    const locale = ALLOWED_LOCALES.has(String(body.locale)) ? String(body.locale) : 'fr';
    const consent_newsletter = body.consent_newsletter === true;

    let arrival_year: number | null = null;
    if (body.arrival_year !== null && body.arrival_year !== undefined && body.arrival_year !== '') {
      const y = Number(body.arrival_year);
      const currentYear = new Date().getFullYear();
      if (!Number.isFinite(y) || y < 2000 || y > currentYear) {
        return json({ error: 'invalid_arrival_year' }, 400);
      }
      arrival_year = y;
    }

    // Rate limit par IP hashée
    const db = createClient(SUPABASE_URL, SERVICE_ROLE);
    const salt = await getSalt(db);
    const ip = clientIp(req);
    const ipHash = await hashIp(ip, salt);

    const { data: rlOk, error: rlErr } = await db.rpc('check_rate_limit', {
      p_kind: 'membership',
      p_ip_hash: ipHash,
      p_per_minute: 2,
      p_per_hour: 5,
    });

    if (rlErr) {
      console.error('[membership-submit] rate_limit rpc failed', rlErr);
    } else if (rlOk === false) {
      console.warn('[membership-submit] rate limit hit for ip_hash', ipHash.slice(0, 8));
      return json({ error: 'rate_limit_exceeded' }, 429);
    }

    // INSERT via service_role
    const user_agent = (req.headers.get('user-agent') || '').slice(0, 500);
    const { error: insertErr } = await db.from('membership_applications').insert({
      first_name, last_name, email, phone, institution, study_level,
      field_of_study, city, arrival_year, motivation, referral_source,
      consent_privacy, consent_newsletter, user_agent, locale,
    });

    if (insertErr) {
      console.error('[membership-submit] insert failed', insertErr);
      if (insertErr.code === '23505') return json({ error: 'duplicate' }, 409);
      if (String(insertErr.message || '').includes('global_insert_cap')) {
        return json({ error: 'temporarily_unavailable' }, 503);
      }
      return json({ error: 'insert_failed' }, 500);
    }

    return json({ ok: true }, 200);
  } catch (err) {
    console.error('[membership-submit] fatal', err);
    return json({ error: 'internal_error' }, 500);
  }
});
