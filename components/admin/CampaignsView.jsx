import React, { useEffect, useMemo, useState } from 'react';
import {
  Send,
  Loader2,
  Plus,
  Pencil,
  Trash2,
  X,
  AlertCircle,
  CheckCircle2,
  Eye,
  Clock,
  Mail,
  Save,
  FlaskConical,
  Rocket,
  Users,
} from 'lucide-react';
import { supabase } from '../../src/lib/supabase';

/* ===========================================================
 *  CampaignsView — onglet "Campagnes" du dashboard admin
 *  ---------------------------------------------------------
 *  - Liste des campagnes (drafts + envoyées)
 *  - Création / édition via modal (Markdown + preview live)
 *  - Envoi de test (à l'admin)
 *  - Envoi réel (à tous les abonnés confirmés) — double confirmation
 *  - Realtime sync via supabase.channel
 * =========================================================== */

const STATUS_META = {
  draft:   { label: 'Brouillon', cls: 'bg-stone-100 text-stone-700 border-stone-300', dot: 'bg-stone-400', icon: Pencil },
  sending: { label: 'Envoi...',  cls: 'bg-blue-100 text-blue-800 border-blue-300',    dot: 'bg-blue-500 animate-pulse', icon: Loader2 },
  sent:    { label: 'Envoyée',   cls: 'bg-emerald-100 text-emerald-800 border-emerald-300', dot: 'bg-emerald-500', icon: CheckCircle2 },
  failed:  { label: 'Échouée',   cls: 'bg-red-100 text-red-800 border-red-300',       dot: 'bg-red-500', icon: AlertCircle },
};

const EMPTY_CAMPAIGN = {
  subject: '',
  preheader: '',
  body_markdown: '',
};

/* ---------- Markdown preview (client-side, même logique que l'edge function mais
 *  ici on peut être plus tolérant : on escape quand même l'HTML brut pour refléter
 *  exactement ce que recevra le destinataire) ---------- */
function escapeHtml(s) {
  return String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function safeUrl(u) {
  try {
    const url = new URL(String(u).trim());
    if (['http:', 'https:', 'mailto:'].includes(url.protocol)) return url.toString();
  } catch (_) {}
  return '#';
}

function inlineMd(s) {
  // Attention : s est déjà HTML-escaped. On applique les patterns sur l'escaped.
  let out = s;
  // Images  ![alt](url)
  out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_m, alt, url) =>
    `<img src="${safeUrl(url)}" alt="${alt}" style="max-width:100%;height:auto;border-radius:8px;margin:12px 0;" />`);
  // Liens  [text](url)
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, text, url) =>
    `<a href="${safeUrl(url)}" style="color:#047857;text-decoration:underline;">${text}</a>`);
  // Gras **x**
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  // Italique *x*
  out = out.replace(/(^|[\s(])\*([^*]+)\*(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>');
  return out;
}

function renderMarkdown(src) {
  const lines = escapeHtml(src).split('\n');
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (/^\s*$/.test(line)) { i++; continue; }
    // Horizontal rule
    if (/^---+\s*$/.test(line)) {
      blocks.push('<hr style="border:none;border-top:1px solid #e7e5e4;margin:24px 0;" />');
      i++; continue;
    }
    // Headings
    const h = line.match(/^(#{1,3})\s+(.+)$/);
    if (h) {
      const level = h[1].length;
      const size = level === 1 ? '1.6rem' : level === 2 ? '1.3rem' : '1.1rem';
      blocks.push(`<h${level} style="font-family:Georgia,serif;color:#064e3b;font-size:${size};margin:20px 0 8px;">${inlineMd(h[2])}</h${level}>`);
      i++; continue;
    }
    // Unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(`<li style="margin:4px 0;">${inlineMd(lines[i].replace(/^\s*[-*]\s+/, ''))}</li>`);
        i++;
      }
      blocks.push(`<ul style="padding-left:24px;margin:12px 0;">${items.join('')}</ul>`);
      continue;
    }
    // Paragraph (agglomère lignes consécutives non-vides)
    const para = [];
    while (i < lines.length && !/^\s*$/.test(lines[i]) && !/^#{1,3}\s/.test(lines[i]) && !/^---+\s*$/.test(lines[i]) && !/^\s*[-*]\s+/.test(lines[i])) {
      para.push(lines[i]);
      i++;
    }
    blocks.push(`<p style="margin:12px 0;line-height:1.6;color:#292524;">${inlineMd(para.join(' '))}</p>`);
  }
  return blocks.join('\n');
}

/* ===========================================================
 *  Main view
 * =========================================================== */
export default function CampaignsView({ adminEmail, pushToast }) {
  const [campaigns, setCampaigns] = useState([]);
  const [subscribersCount, setSubscribersCount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // null | {} | campaign
  const [viewing, setViewing] = useState(null); // lecture seule

  /* ---------- Fetch + realtime ---------- */
  const loadCampaigns = async () => {
    setLoading(true);
    const [{ data: camps, error }, { count }] = await Promise.all([
      supabase
        .from('newsletter_campaigns')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase
        .from('newsletter_subscribers')
        .select('*', { count: 'exact', head: true })
        .eq('confirmed', true),
    ]);
    if (error) {
      pushToast?.({ kind: 'error', text: `Erreur chargement : ${error.message}` });
    } else {
      setCampaigns(camps || []);
    }
    setSubscribersCount(typeof count === 'number' ? count : null);
    setLoading(false);
  };

  useEffect(() => {
    loadCampaigns();
    const channel = supabase
      .channel('campaigns-admin')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'newsletter_campaigns' }, () => {
        loadCampaigns();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- Actions CRUD ---------- */
  const saveCampaign = async (form) => {
    if (form.id) {
      // Update (drafts only — le form l'interdit côté UI)
      const { error } = await supabase
        .from('newsletter_campaigns')
        .update({
          subject: form.subject.trim(),
          preheader: form.preheader?.trim() || null,
          body_markdown: form.body_markdown,
        })
        .eq('id', form.id);
      if (error) {
        pushToast?.({ kind: 'error', text: `Erreur : ${error.message}` });
        return false;
      }
      pushToast?.({ kind: 'success', text: 'Campagne mise à jour' });
    } else {
      const { error } = await supabase
        .from('newsletter_campaigns')
        .insert({
          subject: form.subject.trim(),
          preheader: form.preheader?.trim() || null,
          body_markdown: form.body_markdown,
          status: 'draft',
          created_by: adminEmail,
        });
      if (error) {
        pushToast?.({ kind: 'error', text: `Erreur : ${error.message}` });
        return false;
      }
      pushToast?.({ kind: 'success', text: 'Brouillon enregistré' });
    }
    return true;
  };

  const deleteCampaign = async (c) => {
    if (!window.confirm(`Supprimer la campagne "${c.subject}" ?\n\nCette action est irréversible.`)) return;
    const { error } = await supabase
      .from('newsletter_campaigns')
      .delete()
      .eq('id', c.id);
    if (error) {
      pushToast?.({ kind: 'error', text: `Erreur : ${error.message}` });
    } else {
      pushToast?.({ kind: 'success', text: 'Campagne supprimée' });
    }
  };

  /* ---------- Envoi (test / prod) ---------- */
  const invokeSend = async (campaignId, mode) => {
    // mode = 'test' | 'send'
    const { data, error } = await supabase.functions.invoke('newsletter-send', {
      body: { campaign_id: campaignId, mode },
    });
    if (error) {
      // Récupérer le vrai message d'erreur si possible
      let msg = error.message || 'Erreur inconnue';
      try {
        if (error.context?.body) {
          const text = await error.context.text?.();
          if (text) {
            const json = JSON.parse(text);
            if (json?.error) msg = json.error;
          }
        }
      } catch (_) {}
      return { ok: false, error: msg };
    }
    return { ok: true, data };
  };

  const sendTest = async (c) => {
    pushToast?.({ kind: 'info', text: 'Envoi du test en cours…' });
    const r = await invokeSend(c.id, 'test');
    if (r.ok) {
      pushToast?.({ kind: 'success', text: `Email test envoyé à ${adminEmail}` });
    } else {
      pushToast?.({ kind: 'error', text: `Test échoué : ${r.error}` });
    }
  };

  const sendForReal = async (c) => {
    if (subscribersCount === 0) {
      pushToast?.({ kind: 'error', text: 'Aucun abonné confirmé à qui envoyer.' });
      return;
    }
    const confirm1 = window.confirm(
      `Envoyer "${c.subject}" à ${subscribersCount ?? '?'} abonné(s) confirmé(s) ?\n\n` +
      `Cette action est irréversible. Les emails partent immédiatement.`
    );
    if (!confirm1) return;
    const confirm2 = window.prompt(
      `Pour confirmer, tape "ENVOYER" ci-dessous (en majuscules) :`
    );
    if (confirm2?.trim().toUpperCase() !== 'ENVOYER') {
      pushToast?.({ kind: 'info', text: 'Envoi annulé.' });
      return;
    }
    pushToast?.({ kind: 'info', text: 'Envoi en cours — ne pas fermer la page…' });
    const r = await invokeSend(c.id, 'send');
    if (r.ok) {
      const { sent, failed, total } = r.data || {};
      if (failed > 0) {
        pushToast?.({ kind: 'error', text: `Envoyé : ${sent}/${total} · Échecs : ${failed}` });
      } else {
        pushToast?.({ kind: 'success', text: `Campagne envoyée à ${sent}/${total} abonné(s)` });
      }
    } else {
      pushToast?.({ kind: 'error', text: `Envoi échoué : ${r.error}` });
    }
  };

  /* ---------- Stats ---------- */
  const stats = useMemo(() => ({
    drafts: campaigns.filter((c) => c.status === 'draft').length,
    sent: campaigns.filter((c) => c.status === 'sent').length,
    totalDelivered: campaigns.reduce((sum, c) => sum + (c.sent_count || 0), 0),
  }), [campaigns]);

  /* ---------- Render ---------- */
  return (
    <div className="space-y-6">
      <style>{`
        .camp-input {
          width: 100%;
          padding: 0.625rem 0.875rem;
          border-radius: 0.5rem;
          border: 1px solid rgb(214 211 209);
          background: white;
          color: rgb(41 37 36);
          font-size: 0.95rem;
        }
        .camp-input:focus {
          outline: none;
          border-color: rgb(202 138 4);
          box-shadow: 0 0 0 3px rgb(234 179 8 / 0.15);
        }
        .dark .camp-input {
          background: rgb(41 37 36);
          border-color: rgb(68 64 60);
          color: rgb(245 245 244);
        }
      `}</style>

      {/* Header stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard icon={Users}  label="Abonnés confirmés" value={subscribersCount ?? '…'} accent="emerald" />
        <StatCard icon={Pencil} label="Brouillons"        value={stats.drafts}     accent="stone" />
        <StatCard icon={Send}   label="Envoyées"          value={stats.sent}       accent="yellow" />
        <StatCard icon={Mail}   label="Emails délivrés"   value={stats.totalDelivered} accent="blue" />
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-serif font-bold text-emerald-900 dark:text-yellow-400">
          Campagnes newsletter
        </h2>
        <button
          onClick={() => setEditing({ ...EMPTY_CAMPAIGN })}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-900 text-white hover:bg-emerald-800 font-semibold shadow-md transition-all press"
        >
          <Plus size={18} />
          Nouvelle campagne
        </button>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-stone-500">
          <Loader2 size={32} className="animate-spin mb-3" />
          Chargement des campagnes…
        </div>
      ) : campaigns.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-stone-300 dark:border-stone-700 p-12 text-center">
          <Mail size={40} className="mx-auto mb-3 text-stone-400" />
          <p className="text-stone-600 dark:text-stone-400 mb-4">
            Aucune campagne pour l'instant.
          </p>
          <button
            onClick={() => setEditing({ ...EMPTY_CAMPAIGN })}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-900 text-white hover:bg-emerald-800 font-semibold press"
          >
            <Plus size={18} />
            Créer la première
          </button>
        </div>
      ) : (
        <div className="grid gap-3">
          {campaigns.map((c) => (
            <CampaignCard
              key={c.id}
              campaign={c}
              onEdit={() => setEditing(c)}
              onView={() => setViewing(c)}
              onDelete={() => deleteCampaign(c)}
              onSendTest={() => sendTest(c)}
              onSendReal={() => sendForReal(c)}
            />
          ))}
        </div>
      )}

      {/* Editor modal */}
      {editing && (
        <CampaignEditor
          campaign={editing}
          onClose={() => setEditing(null)}
          onSave={async (form) => {
            const ok = await saveCampaign(form);
            if (ok) setEditing(null);
          }}
        />
      )}

      {/* Viewer modal (read-only for sent) */}
      {viewing && (
        <CampaignViewer
          campaign={viewing}
          onClose={() => setViewing(null)}
          onSendTest={() => sendTest(viewing)}
        />
      )}
    </div>
  );
}

/* ===========================================================
 *  Sub-components
 * =========================================================== */
function StatCard({ icon: Icon, label, value, accent }) {
  const accents = {
    emerald: 'text-emerald-700 bg-emerald-50 dark:bg-emerald-900/20 dark:text-emerald-300',
    yellow:  'text-yellow-700 bg-yellow-50 dark:bg-yellow-900/20 dark:text-yellow-300',
    stone:   'text-stone-700 bg-stone-100 dark:bg-stone-800 dark:text-stone-200',
    blue:    'text-blue-700 bg-blue-50 dark:bg-blue-900/20 dark:text-blue-300',
  };
  return (
    <div className="rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 p-4 flex items-center gap-3">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${accents[accent]}`}>
        <Icon size={20} />
      </div>
      <div className="min-w-0">
        <div className="text-xs text-stone-500 dark:text-stone-400 truncate">{label}</div>
        <div className="text-xl font-bold text-stone-900 dark:text-stone-100">{value}</div>
      </div>
    </div>
  );
}

function CampaignCard({ campaign: c, onEdit, onView, onDelete, onSendTest, onSendReal }) {
  const meta = STATUS_META[c.status] || STATUS_META.draft;
  const isDraft = c.status === 'draft';
  const isSending = c.status === 'sending';
  const isFinal = c.status === 'sent' || c.status === 'failed';

  return (
    <div className="rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 p-4 md:p-5 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold rounded-full border ${meta.cls}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
              {meta.label}
            </span>
            <span className="text-xs text-stone-500 dark:text-stone-400">
              {new Date(c.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
            </span>
            {c.sent_at && (
              <span className="text-xs text-emerald-700 dark:text-emerald-400">
                · envoyée le {new Date(c.sent_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}
              </span>
            )}
          </div>
          <h3 className="text-base md:text-lg font-semibold text-stone-900 dark:text-stone-100 truncate">
            {c.subject}
          </h3>
          {c.preheader && (
            <p className="text-sm text-stone-600 dark:text-stone-400 truncate mt-0.5">
              {c.preheader}
            </p>
          )}
          {isFinal && (
            <div className="flex items-center gap-3 mt-2 text-xs text-stone-600 dark:text-stone-400">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 size={14} className="text-emerald-600" />
                {c.sent_count} envoyé{c.sent_count > 1 ? 's' : ''}
              </span>
              {c.failed_count > 0 && (
                <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400">
                  <AlertCircle size={14} />
                  {c.failed_count} échec{c.failed_count > 1 ? 's' : ''}
                </span>
              )}
              {c.recipient_count != null && (
                <span>
                  / {c.recipient_count} destinataire{c.recipient_count > 1 ? 's' : ''}
                </span>
              )}
            </div>
          )}
          {c.last_error && (
            <div className="mt-2 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-900/20 px-2 py-1 rounded">
              {c.last_error}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {isSending && (
            <span className="inline-flex items-center gap-2 px-3 py-1.5 text-sm text-blue-700 dark:text-blue-300">
              <Loader2 size={16} className="animate-spin" />
              En cours…
            </span>
          )}
          {isDraft && (
            <>
              <button
                onClick={onSendTest}
                title="Envoyer un email de test à l'admin"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border border-stone-300 dark:border-stone-600 hover:border-yellow-500 text-stone-700 dark:text-stone-200 press"
              >
                <FlaskConical size={14} />
                Test
              </button>
              <button
                onClick={onEdit}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border border-stone-300 dark:border-stone-600 hover:border-emerald-500 text-stone-700 dark:text-stone-200 press"
              >
                <Pencil size={14} />
                Éditer
              </button>
              <button
                onClick={onSendReal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg bg-emerald-900 text-white hover:bg-emerald-800 font-semibold press"
              >
                <Rocket size={14} />
                Envoyer
              </button>
            </>
          )}
          {isFinal && (
            <button
              onClick={onView}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border border-stone-300 dark:border-stone-600 hover:border-yellow-500 text-stone-700 dark:text-stone-200 press"
            >
              <Eye size={14} />
              Voir
            </button>
          )}
          <button
            onClick={onDelete}
            disabled={isSending}
            title="Supprimer"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-stone-300 dark:border-stone-600 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-40 disabled:cursor-not-allowed press"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ===========================================================
 *  Editor modal — création / édition (drafts seulement)
 * =========================================================== */
function CampaignEditor({ campaign, onClose, onSave }) {
  const [form, setForm] = useState({
    id: campaign.id,
    subject: campaign.subject || '',
    preheader: campaign.preheader || '',
    body_markdown: campaign.body_markdown || '',
  });
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState('edit'); // edit | preview

  const readOnly = campaign.status && campaign.status !== 'draft';

  const subjectLen = form.subject.length;
  const preheaderLen = form.preheader.length;
  const bodyLen = form.body_markdown.length;
  const valid = form.subject.trim().length > 0 && form.body_markdown.trim().length > 0 && !readOnly;

  const submit = async (e) => {
    e.preventDefault();
    if (!valid || saving) return;
    setSaving(true);
    await onSave(form);
    setSaving(false);
  };

  const previewHtml = useMemo(() => renderMarkdown(form.body_markdown), [form.body_markdown]);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm p-2 md:p-6 overflow-y-auto">
      <div className="bg-white dark:bg-stone-900 rounded-2xl shadow-2xl w-full max-w-3xl my-4 md:my-8">
        {/* Header */}
        <div className="flex items-center justify-between p-4 md:p-5 border-b border-stone-200 dark:border-stone-700 sticky top-0 bg-white dark:bg-stone-900 rounded-t-2xl z-10">
          <div>
            <h3 className="text-lg md:text-xl font-serif font-bold text-emerald-900 dark:text-yellow-400">
              {form.id ? 'Éditer la campagne' : 'Nouvelle campagne'}
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              {readOnly ? 'Lecture seule (campagne déjà envoyée)' : 'Rédigez, prévisualisez, puis testez avant d\'envoyer'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-500"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={submit} className="p-4 md:p-5 space-y-4">
          {/* Tabs */}
          <div className="flex gap-1 border-b border-stone-200 dark:border-stone-700 -mb-px">
            <TabBtn active={tab === 'edit'} onClick={() => setTab('edit')} label="Rédaction" />
            <TabBtn active={tab === 'preview'} onClick={() => setTab('preview')} label="Aperçu" />
          </div>

          {tab === 'edit' && (
            <div className="space-y-4">
              <Field
                label="Objet de l'email"
                hint={`${subjectLen}/150`}
                required
              >
                <input
                  type="text"
                  maxLength={150}
                  disabled={readOnly}
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="camp-input"
                  placeholder="Ex. Newsletter d'avril — nos prochains événements"
                />
              </Field>

              <Field
                label="Pré-header"
                hint={`${preheaderLen}/200 · Aperçu visible dans la boîte de réception`}
              >
                <input
                  type="text"
                  maxLength={200}
                  disabled={readOnly}
                  value={form.preheader}
                  onChange={(e) => setForm({ ...form, preheader: e.target.value })}
                  className="camp-input"
                  placeholder="Petit texte qui apparait à côté du sujet dans Gmail/Outlook"
                />
              </Field>

              <Field
                label="Contenu (Markdown)"
                hint={`${bodyLen} caractères · ## titres · **gras** · *italique* · [lien](url) · ![img](url) · - liste`}
                required
              >
                <textarea
                  rows={18}
                  disabled={readOnly}
                  value={form.body_markdown}
                  onChange={(e) => setForm({ ...form, body_markdown: e.target.value })}
                  className="camp-input font-mono text-sm"
                  placeholder={`## Bonjour à tous !\n\nUn mot sur nos prochains rendez-vous…\n\n**Samedi prochain** — rencontre au Café Turin.\n\n- 14h : accueil\n- 15h : table ronde\n- 17h : pot de l'amitié\n\n[Plus d'infos sur le site](https://aemnicepaca.com/events)`}
                />
              </Field>
            </div>
          )}

          {tab === 'preview' && (
            <div className="space-y-3">
              <div className="text-xs text-stone-500 dark:text-stone-400">
                Ceci est un aperçu du <strong>corps</strong> de l'email. Le header AEM et le footer de désinscription
                seront ajoutés automatiquement à l'envoi.
              </div>
              <div className="rounded-xl border border-stone-200 dark:border-stone-700 bg-white p-6 overflow-auto max-h-[60vh]">
                <div className="text-xs text-stone-500 mb-3 pb-3 border-b border-stone-100">
                  <strong className="text-stone-700">Objet :</strong> {form.subject || <em>(vide)</em>}
                  {form.preheader && (
                    <div className="mt-1"><strong className="text-stone-700">Pré-header :</strong> {form.preheader}</div>
                  )}
                </div>
                {form.body_markdown.trim() ? (
                  <div
                    className="text-stone-800"
                    dangerouslySetInnerHTML={{ __html: previewHtml }}
                  />
                ) : (
                  <p className="text-stone-400 italic">Le contenu est vide.</p>
                )}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-2 pt-4 border-t border-stone-200 dark:border-stone-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-stone-300 dark:border-stone-600 text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 press"
            >
              Annuler
            </button>
            <div className="flex-1" />
            {!readOnly && (
              <button
                type="submit"
                disabled={!valid || saving}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-emerald-900 text-white hover:bg-emerald-800 font-semibold disabled:opacity-50 disabled:cursor-not-allowed press"
              >
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                {form.id ? 'Enregistrer' : 'Créer le brouillon'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

/* ===========================================================
 *  Viewer modal — read-only (campagnes déjà envoyées)
 * =========================================================== */
function CampaignViewer({ campaign: c, onClose, onSendTest }) {
  const previewHtml = useMemo(() => renderMarkdown(c.body_markdown), [c.body_markdown]);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm p-2 md:p-6 overflow-y-auto">
      <div className="bg-white dark:bg-stone-900 rounded-2xl shadow-2xl w-full max-w-3xl my-4 md:my-8">
        <div className="flex items-center justify-between p-4 md:p-5 border-b border-stone-200 dark:border-stone-700 sticky top-0 bg-white dark:bg-stone-900 rounded-t-2xl z-10">
          <div className="min-w-0">
            <h3 className="text-lg md:text-xl font-serif font-bold text-emerald-900 dark:text-yellow-400 truncate">
              {c.subject}
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              Envoyée le {c.sent_at ? new Date(c.sent_at).toLocaleString('fr-FR') : '—'}
              {' · '}
              {c.sent_count} envoyé{c.sent_count > 1 ? 's' : ''}
              {c.failed_count > 0 ? ` · ${c.failed_count} échec(s)` : ''}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-500"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-4 md:p-5 space-y-4">
          <div className="rounded-xl border border-stone-200 dark:border-stone-700 bg-white p-6 overflow-auto max-h-[60vh]">
            <div className="text-xs text-stone-500 mb-3 pb-3 border-b border-stone-100">
              {c.preheader && <div><strong className="text-stone-700">Pré-header :</strong> {c.preheader}</div>}
            </div>
            <div
              className="text-stone-800"
              dangerouslySetInnerHTML={{ __html: previewHtml }}
            />
          </div>

          <div className="flex gap-2 pt-3 border-t border-stone-200 dark:border-stone-700">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-stone-300 dark:border-stone-600 text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 press"
            >
              Fermer
            </button>
            <div className="flex-1" />
            <button
              onClick={onSendTest}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-stone-300 dark:border-stone-600 hover:border-yellow-500 text-stone-700 dark:text-stone-200 press"
            >
              <FlaskConical size={16} />
              Renvoyer en test
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ===========================================================
 *  Tiny helpers
 * =========================================================== */
function Field({ label, hint, required, children }) {
  return (
    <label className="block">
      <div className="flex items-baseline justify-between mb-1">
        <span className="text-sm font-semibold text-stone-700 dark:text-stone-300">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </span>
        {hint && <span className="text-xs text-stone-500 dark:text-stone-400">{hint}</span>}
      </div>
      {children}
    </label>
  );
}

function TabBtn({ active, onClick, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
        active
          ? 'border-emerald-900 dark:border-yellow-400 text-emerald-900 dark:text-yellow-400'
          : 'border-transparent text-stone-500 hover:text-stone-700 dark:hover:text-stone-300'
      }`}
    >
      {label}
    </button>
  );
}
