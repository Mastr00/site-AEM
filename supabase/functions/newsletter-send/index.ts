// ============================================================
//  Edge Function : newsletter-send
// ============================================================
//  Envoie une campagne newsletter aux abonnés confirmés, ou un
//  test à une seule adresse. Appelée depuis le dashboard admin.
//
//  Deux modes :
//    - mode='test'  → envoi unique à testEmail (par défaut : email de l'admin connecté)
//    - mode='send'  → envoi à tous les confirmed=true, avec unsubscribe personnalisé
//
//  Sécurité :
//    verify_jwt=true : le JWT de session Supabase est vérifié automatiquement
//    (signé par le projet). En plus, le code vérifie que l'email du JWT
//    correspond à une ligne active de admin_users.
//
//  Secrets (env vars Supabase) :
//    - SUPABASE_URL             (auto)
//    - SUPABASE_SERVICE_ROLE_KEY (auto)
//    - RESEND_API_KEY           (manuel)
//    - PUBLIC_SITE_URL          (ex: https://aemnicepaca.com)
//    - FROM_EMAIL               (ex: newsletter@aemnicepaca.com)
// ============================================================

// @ts-ignore — Deno env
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

/* ============================================================
 *  Mini-Markdown → HTML
 *  -----------------------------------------------------------
 *  Sous-ensemble safe pour emails : headings, bold, italic, liens,
 *  images, listes, hr. Escape HTML d'abord puis applique les regex
 *  sur le texte échappé — impossible d'injecter du HTML arbitraire.
 * ============================================================ */
function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

function safeUrl(url: string): string {
  // Whitelist des protocoles pour bloquer javascript:, data:, etc.
  return /^(https?:|mailto:)/i.test(url.trim()) ? url.trim() : '#';
}

function inlineMd(s: string): string {
  // L'input `s` a déjà passé escapeHtml. Les regex opèrent sur le
  // texte échappé donc aucune balise HTML injectée par l'utilisateur
  // ne survit — seuls les éléments qu'on génère ici (a, strong, em, img)
  // apparaîtront dans le rendu final.
  let text = s;
  // Images (avant links, sinon ![]() matche le link pattern)
  text = text.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, src) => {
    const url = safeUrl(src);
    return `<img src="${url}" alt="${alt}" style="max-width:100%;height:auto;border-radius:8px;margin:12px 0;display:block" />`;
  });
  // Links
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t, href) => {
    const url = safeUrl(href);
    return `<a href="${url}" style="color:#059669;text-decoration:underline">${t}</a>`;
  });
  // Bold puis italic (ordre important)
  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return text;
}

export function renderMarkdown(md: string): string {
  const lines = md.replace(/\r\n?/g, '\n').split('\n');
  const blocks: string[] = [];
  let para: string[] = [];
  let list: string[] = [];

  const flushPara = () => {
    if (para.length) {
      blocks.push(
        `<p style="margin:0 0 16px;line-height:1.7;color:#44403c;font-size:15px">${inlineMd(escapeHtml(para.join(' ')))}</p>`,
      );
      para = [];
    }
  };
  const flushList = () => {
    if (list.length) {
      blocks.push(
        `<ul style="margin:0 0 16px;padding-left:22px;line-height:1.7;color:#44403c;font-size:15px">${
          list.map((i) => `<li style="margin-bottom:6px">${inlineMd(escapeHtml(i))}</li>`).join('')
        }</ul>`,
      );
      list = [];
    }
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (line === '') { flushPara(); flushList(); continue; }
    if (/^---+$/.test(line)) {
      flushPara(); flushList();
      blocks.push('<hr style="border:none;border-top:1px solid #e7e5e4;margin:24px 0" />');
      continue;
    }
    let m;
    if ((m = /^# (.+)/.exec(line))) {
      flushPara(); flushList();
      blocks.push(`<h1 style="margin:24px 0 12px;font-family:Georgia,serif;font-size:24px;color:#064e3b">${inlineMd(escapeHtml(m[1]))}</h1>`);
      continue;
    }
    if ((m = /^## (.+)/.exec(line))) {
      flushPara(); flushList();
      blocks.push(`<h2 style="margin:22px 0 10px;font-family:Georgia,serif;font-size:20px;color:#064e3b">${inlineMd(escapeHtml(m[1]))}</h2>`);
      continue;
    }
    if ((m = /^### (.+)/.exec(line))) {
      flushPara(); flushList();
      blocks.push(`<h3 style="margin:18px 0 8px;font-family:Georgia,serif;font-size:17px;color:#064e3b">${inlineMd(escapeHtml(m[1]))}</h3>`);
      continue;
    }
    if ((m = /^[-*] (.+)/.exec(line))) {
      flushPara();
      list.push(m[1]);
      continue;
    }
    flushList();
    para.push(line);
  }
  flushPara();
  flushList();
  return blocks.join('\n');
}

/* ============================================================
 *  Email template (brand wrap)
 * ============================================================ */
function wrapEmail(args: {
  subject: string;
  preheader?: string;
  bodyHtml: string;
  unsubscribeUrl: string;
}): string {
  const { subject, preheader, bodyHtml, unsubscribeUrl } = args;
  const preheaderSafe = preheader ? escapeHtml(preheader) : '';
  return `<!doctype html>
<html lang="fr">
<head><meta charset="utf-8"/><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:#fafaf9;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1c1917">
  ${preheaderSafe
      ? `<div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all">${preheaderSafe}</div>`
      : ''}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fafaf9;padding:32px 16px">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,0.06)">
        <tr><td style="background:linear-gradient(135deg,#064e3b,#052e29);padding:36px 32px;text-align:center">
          <h1 style="margin:0;color:#fbbf24;font-family:Georgia,serif;font-size:26px;font-weight:800;letter-spacing:-0.5px">AEM Nice-PACA</h1>
          <p style="margin:6px 0 0;color:#d6d3d1;font-size:13px">Association des Étudiants Marocains</p>
        </td></tr>
        <tr><td style="padding:32px">
          ${bodyHtml}
        </td></tr>
        <tr><td style="padding:20px 32px;background:#fafaf9;border-top:1px solid #e7e5e4">
          <p style="margin:0 0 8px;font-size:12px;color:#78716c;line-height:1.6">
            Vous recevez cet email parce que vous êtes inscrit·e à la newsletter d'AEM Nice-PACA.
          </p>
          <p style="margin:0;font-size:12px;color:#78716c;line-height:1.6">
            <a href="${unsubscribeUrl}" style="color:#059669;text-decoration:underline">Se désinscrire</a>
            &nbsp;·&nbsp;
            <a href="https://aemnicepaca.com" style="color:#059669;text-decoration:underline">aemnicepaca.com</a>
          </p>
        </td></tr>
      </table>
      <p style="margin:16px 0 0;font-size:11px;color:#a8a29e">AEM Nice-PACA · 7 Boulevard Auguste Raynaud, 06100 Nice</p>
    </td></tr>
  </table>
</body>
</html>`;
}

/* ============================================================
 *  Resend batch send — chunks de 100 max
 * ============================================================ */
type ResendEmail = { from: string; to: string[]; subject: string; html: string };

async function sendBatches(
  apiKey: string,
  emails: ResendEmail[],
): Promise<{ ok: number; failed: number; errors: string[] }> {
  const errors: string[] = [];
  let ok = 0;
  let failed = 0;

  // Chunks de 100 (limite Resend)
  for (let i = 0; i < emails.length; i += 100) {
    const chunk = emails.slice(i, i + 100);
    try {
      const res = await fetch('https://api.resend.com/emails/batch', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(chunk),
      });
      if (res.ok) {
        ok += chunk.length;
      } else {
        const text = await res.text();
        failed += chunk.length;
        errors.push(`chunk ${Math.floor(i / 100) + 1}: HTTP ${res.status} — ${text.slice(0, 200)}`);
      }
    } catch (err) {
      failed += chunk.length;
      errors.push(`chunk ${Math.floor(i / 100) + 1} exception: ${(err as Error).message}`);
    }
  }
  return { ok, failed, errors };
}

/* ============================================================
 *  Handler
 * ============================================================ */
serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS });
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: CORS_HEADERS });

  try {
    // @ts-ignore
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    // @ts-ignore
    const SERVICE_ROLE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    // @ts-ignore
    const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
    // @ts-ignore
    const SITE_URL = Deno.env.get('PUBLIC_SITE_URL') || 'https://aemnicepaca.com';
    // @ts-ignore
    const FROM_EMAIL = Deno.env.get('FROM_EMAIL') || 'AEM Nice-PACA <onboarding@resend.dev>';

    if (!SUPABASE_URL || !SERVICE_ROLE || !RESEND_API_KEY) {
      return json({ error: 'Server not configured' }, 500);
    }

    // ---- Auth : double check du JWT (verify_jwt=true fait déjà le premier côté runtime)
    const authHeader = req.headers.get('Authorization') || '';
    const adminClient = createClient(SUPABASE_URL, SERVICE_ROLE, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userErr } = await adminClient.auth.getUser();
    if (userErr || !user?.email) {
      return json({ error: 'unauthorized' }, 401);
    }
    // Client service-role : contourne la RLS pour les lectures et mises à jour
    const db = createClient(SUPABASE_URL, SERVICE_ROLE);
    const actorEmail = user.email.toLowerCase();
    const { data: admin } = await db
      .from('admin_users').select('email').eq('email', actorEmail).eq('active', true).maybeSingle();
    if (!admin) return json({ error: 'forbidden' }, 403);

    const body = await req.json().catch(() => ({}));
    const { campaignId, mode, testEmail } = body as {
      campaignId?: string;
      mode?: 'test' | 'send';
      testEmail?: string;
    };

    if (!campaignId || typeof campaignId !== 'string') return json({ error: 'campaignId required' }, 400);
    if (mode !== 'test' && mode !== 'send') return json({ error: 'mode must be test or send' }, 400);

    // ---- Load campaign
    const { data: campaign, error: loadErr } = await db
      .from('newsletter_campaigns')
      .select('id, subject, preheader, body_markdown, status')
      .eq('id', campaignId)
      .single();

    if (loadErr || !campaign) return json({ error: 'campaign_not_found' }, 404);
    if (mode === 'send' && campaign.status === 'sent') {
      return json({ error: 'already_sent' }, 409);
    }
    if (mode === 'send' && campaign.status === 'sending') {
      return json({ error: 'already_sending' }, 409);
    }

    const bodyHtml = renderMarkdown(campaign.body_markdown);

    // ============================================================
    //  MODE TEST : envoi unique, pas de mise à jour DB
    // ============================================================
    if (mode === 'test') {
      const to = (testEmail || user.email).toLowerCase().trim();
      const html = wrapEmail({
        subject: campaign.subject,
        preheader: campaign.preheader || undefined,
        bodyHtml,
        // En test, lien d'unsub factice (ça reste un test)
        unsubscribeUrl: `${SITE_URL}/newsletter/unsubscribe?token=TEST`,
      });
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: FROM_EMAIL,
          to: [to],
          subject: `[TEST] ${campaign.subject}`,
          html,
        }),
      });
      if (!res.ok) {
        const text = await res.text();
        return json({ error: 'test_send_failed', status: res.status, body: text.slice(0, 300) }, 502);
      }
      return json({ ok: true, mode: 'test', to });
    }

    // ============================================================
    //  MODE SEND : envoi réel à tous les confirmés
    // ============================================================
    // Lock : passage à status='sending' pour empêcher double-clic
    await db
      .from('newsletter_campaigns')
      .update({ status: 'sending' })
      .eq('id', campaign.id);

    // Journal : le trigger ne voit pas qui agit ici (service_role)
    await db.from('admin_activity_log').insert({
      actor_email: actorEmail, action: 'send', entity: 'newsletter_campaigns',
      entity_id: campaign.id, label: campaign.subject,
    });

    // Fetch des abonnés confirmés (service_role bypass RLS)
    const { data: subs, error: subsErr } = await db
      .from('newsletter_subscribers')
      .select('email, unsubscribe_token')
      .eq('confirmed', true);

    if (subsErr) {
      await db.from('newsletter_campaigns')
        .update({ status: 'failed', last_error: `subs fetch: ${subsErr.message}` })
        .eq('id', campaign.id);
      return json({ error: 'subs_fetch_failed' }, 500);
    }

    const recipients = subs || [];

    // Construit le batch d'emails personnalisés (unsubscribe unique par destinataire)
    const emails: ResendEmail[] = recipients.map((r) => ({
      from: FROM_EMAIL,
      to: [r.email],
      subject: campaign.subject,
      html: wrapEmail({
        subject: campaign.subject,
        preheader: campaign.preheader || undefined,
        bodyHtml,
        unsubscribeUrl: `${SITE_URL}/newsletter/unsubscribe?token=${r.unsubscribe_token}`,
      }),
    }));

    if (emails.length === 0) {
      await db.from('newsletter_campaigns')
        .update({
          status: 'sent',
          sent_at: new Date().toISOString(),
          recipient_count: 0,
          sent_count: 0,
        })
        .eq('id', campaign.id);
      return json({ ok: true, mode: 'send', sent: 0, failed: 0, info: 'no_recipients' });
    }

    const { ok: sentCount, failed: failedCount, errors } = await sendBatches(RESEND_API_KEY, emails);

    const finalStatus: 'sent' | 'failed' = sentCount > 0 ? 'sent' : 'failed';
    await db.from('newsletter_campaigns')
      .update({
        status: finalStatus,
        sent_at: new Date().toISOString(),
        recipient_count: emails.length,
        sent_count: sentCount,
        failed_count: failedCount,
        last_error: errors.length ? errors.join(' | ').slice(0, 1000) : null,
      })
      .eq('id', campaign.id);

    return json({
      ok: finalStatus === 'sent',
      mode: 'send',
      sent: sentCount,
      failed: failedCount,
      errors: errors.slice(0, 3),
    });
  } catch (err) {
    console.error('[newsletter-send] fatal', err);
    return json({ error: 'internal', message: (err as Error).message }, 500);
  }
});
