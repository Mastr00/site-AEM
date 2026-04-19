// ============================================================
//  Edge Function : newsletter-confirm-send
// ============================================================
//  Appelée en server-to-server par `newsletter-subscribe` après un
//  INSERT réussi dans newsletter_subscribers. Récupère le token via
//  l'email, génère un lien de confirmation, et envoie l'email via Resend.
//
//  Déployée avec verify_jwt=false : le JWT anon publique n'ajoutait
//  aucune sécurité. À la place, on exige un X-Internal-Secret que seul
//  un autre code serveur (ayant service_role) peut récupérer depuis
//  app_settings.internal_call_secret. Sans ce header, 403.
//
//  Secrets à configurer dans Supabase :
//    - SUPABASE_URL           (auto)
//    - SUPABASE_SERVICE_ROLE_KEY (auto)
//    - RESEND_API_KEY         (à créer manuellement)
//    - PUBLIC_SITE_URL        (ex: https://site-aem-aem2.vercel.app)
//    - FROM_EMAIL             (ex: newsletter@aem-nice-paca.fr — doit être un domaine vérifié Resend)
// ============================================================

// @ts-ignore — Deno env (pas dispo en TS local)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
// @ts-ignore
import { serve } from 'https://deno.land/std@0.220.0/http/server.ts';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type, x-internal-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const SUBJECTS: Record<string, string> = {
  fr: 'Confirmez votre inscription à la newsletter AEM Nice-PACA',
  en: 'Confirm your AEM Nice-PACA newsletter subscription',
  ar: 'أكّد اشتراكك في النشرة البريدية — AEM Nice-PACA',
};

const htmlBody = (confirmUrl: string, locale: string) => {
  const greet =
    locale === 'en'
      ? 'Hello!'
      : locale === 'ar'
      ? 'مرحبًا!'
      : 'Bonjour !';
  const intro =
    locale === 'en'
      ? "Thanks for subscribing to the AEM Nice-PACA newsletter. One last click and you're in:"
      : locale === 'ar'
      ? 'شكرًا لاشتراكك في النشرة البريدية لـ AEM Nice-PACA. انقر لتأكيد اشتراكك:'
      : "Merci de vous être inscrit·e à la newsletter AEM Nice-PACA. Un dernier clic pour confirmer :";
  const cta =
    locale === 'en' ? 'Confirm my subscription' : locale === 'ar' ? 'أكّد اشتراكي' : 'Confirmer mon inscription';
  const footer =
    locale === 'en'
      ? "You received this email because someone (probably you) entered this address on our website. If it wasn't you, just ignore this — no action is needed."
      : locale === 'ar'
      ? 'إذا لم تكن أنت من طلب هذا، يمكنك ببساطة تجاهل هذه الرسالة.'
      : "Vous recevez cet email parce que quelqu'un (probablement vous) a renseigné cette adresse sur notre site. Si ce n'est pas vous, ignorez simplement ce message — aucune action n'est nécessaire.";

  return `<!doctype html>
<html lang="${locale}" ${locale === 'ar' ? 'dir="rtl"' : ''}>
<head><meta charset="utf-8"/><title>AEM Nice-PACA</title></head>
<body style="margin:0;padding:0;background:#fafaf9;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1c1917">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fafaf9;padding:32px 16px">
    <tr><td align="center">
      <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,0.06)">
        <tr><td style="background:linear-gradient(135deg,#064e3b,#052e29);padding:40px 32px;text-align:center">
          <h1 style="margin:0;color:#fbbf24;font-family:Georgia,serif;font-size:28px;font-weight:800;letter-spacing:-0.5px">AEM Nice-PACA</h1>
          <p style="margin:8px 0 0;color:#d6d3d1;font-size:14px">${locale === 'en' ? 'Moroccan Students Association' : locale === 'ar' ? 'جمعية الطلبة المغاربة' : 'Association des Étudiants Marocains'}</p>
        </td></tr>
        <tr><td style="padding:32px">
          <p style="margin:0 0 12px;font-size:16px">${greet}</p>
          <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#44403c">${intro}</p>
          <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto">
            <tr><td style="border-radius:10px;background:#064e3b">
              <a href="${confirmUrl}" style="display:inline-block;padding:14px 28px;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px">${cta}</a>
            </td></tr>
          </table>
          <p style="margin:32px 0 0;font-size:13px;color:#78716c;line-height:1.6;word-break:break-all">${confirmUrl}</p>
        </td></tr>
        <tr><td style="padding:24px 32px;background:#fafaf9;border-top:1px solid #e7e5e4">
          <p style="margin:0;font-size:12px;color:#78716c;line-height:1.5">${footer}</p>
        </td></tr>
      </table>
      <p style="margin:16px 0 0;font-size:11px;color:#a8a29e">AEM Nice-PACA · 7 Boulevard Auguste Raynaud, 06100 Nice</p>
    </td></tr>
  </table>
</body>
</html>`;
};

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS });

  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405, headers: CORS_HEADERS });
  }

  try {
    // @ts-ignore
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    // @ts-ignore
    const SERVICE_ROLE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    // @ts-ignore
    const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
    // @ts-ignore
    const SITE_URL = Deno.env.get('PUBLIC_SITE_URL') || 'https://site-aem-aem2.vercel.app';
    // @ts-ignore
    const FROM_EMAIL = Deno.env.get('FROM_EMAIL') || 'AEM Nice-PACA <onboarding@resend.dev>';

    if (!SUPABASE_URL || !SERVICE_ROLE || !RESEND_API_KEY) {
      return new Response(JSON.stringify({ error: 'Server not configured' }), { status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } });
    }

    // Shared-secret check : seuls les appelants qui ont accès à
    // app_settings.internal_call_secret (i.e. une autre Edge Function
    // avec service_role) peuvent déclencher l'envoi d'email.
    const db = createClient(SUPABASE_URL, SERVICE_ROLE);
    const { data: expectedSecret } = await db.rpc('get_app_setting', { p_key: 'internal_call_secret' });
    const providedSecret = req.headers.get('x-internal-secret') || '';
    if (!expectedSecret || providedSecret !== expectedSecret) {
      console.warn('[confirm-send] missing or invalid x-internal-secret');
      return new Response(JSON.stringify({ error: 'forbidden' }), { status: 403, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } });
    }

    const { email, locale = 'fr' } = await req.json();
    if (!email || typeof email !== 'string') {
      return new Response(JSON.stringify({ error: 'email required' }), { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } });
    }

    // Lookup du token (service-role bypass la RLS)
    const { data, error } = await db
      .from('newsletter_subscribers')
      .select('confirmation_token, confirmed')
      .eq('email', email.toLowerCase())
      .single();

    if (error || !data) {
      console.error('[confirm-send] lookup failed', error);
      return new Response(JSON.stringify({ error: 'Subscriber not found' }), { status: 404, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } });
    }

    // Déjà confirmé ? On ne renvoie rien — pas besoin d'ennuyer l'utilisateur.
    if (data.confirmed) {
      return new Response(JSON.stringify({ ok: true, alreadyConfirmed: true }), { headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } });
    }

    const confirmUrl = `${SITE_URL}/newsletter/confirm?token=${data.confirmation_token}`;
    const subject = SUBJECTS[locale] || SUBJECTS.fr;

    // Envoi via Resend
    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: [email],
        subject,
        html: htmlBody(confirmUrl, locale),
      }),
    });

    if (!resendRes.ok) {
      const errTxt = await resendRes.text();
      console.error('[confirm-send] Resend error', resendRes.status, errTxt);
      // Surface the Resend error so ops can diagnose domain / API key issues.
      // The body is short JSON like {"statusCode":403,"name":"validation_error","message":"..."}
      // No PII: just Resend's own error code + message.
      return new Response(
        JSON.stringify({
          error: 'Email send failed',
          resend_status: resendRes.status,
          resend_body: errTxt.slice(0, 500),
          from_used: FROM_EMAIL,
        }),
        { status: 502, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
      );
    }

    return new Response(JSON.stringify({ ok: true }), { headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } });
  } catch (err) {
    console.error('[confirm-send] fatal', err);
    return new Response(JSON.stringify({ error: 'Internal error' }), { status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } });
  }
});
