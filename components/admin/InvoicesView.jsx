import React, { useEffect, useMemo, useState } from 'react';
import {
  FileText,
  Loader2,
  Plus,
  Pencil,
  Trash2,
  X,
  AlertCircle,
  CheckCircle2,
  Eye,
  Download,
  Building2,
  User,
  Save,
  Send,
  Ban,
  Receipt,
  Copy,
} from 'lucide-react';
import { supabase } from '../../src/lib/supabase';

/* ===========================================================
 *  InvoicesView — onglet "Factures" du dashboard admin
 *  ---------------------------------------------------------
 *  - Liste des factures (drafts + envoyées + payées + annulées)
 *  - Création / édition (drafts seulement) via modal
 *  - Numérotation séquentielle atomique côté DB (jamais de trou)
 *  - Génération PDF côté client (jsPDF — lazy-loaded)
 *  - Statuts : draft → sent → paid (ou cancelled à tout moment)
 *  - Realtime sync via supabase.channel
 * =========================================================== */

const STATUS_META = {
  draft:     { label: 'Brouillon', cls: 'bg-stone-100 text-stone-700 border-stone-300', dot: 'bg-stone-400' },
  sent:      { label: 'Envoyée',   cls: 'bg-blue-100 text-blue-800 border-blue-300',    dot: 'bg-blue-500' },
  paid:      { label: 'Payée',     cls: 'bg-emerald-100 text-emerald-800 border-emerald-300', dot: 'bg-emerald-500' },
  cancelled: { label: 'Annulée',   cls: 'bg-red-100 text-red-800 border-red-300',       dot: 'bg-red-500' },
};

const EMPTY_LINE = { description: '', quantity: 1, unit_price_cents: 0 };

const EMPTY_INVOICE = {
  client_name: '',
  client_email: '',
  client_address: '',
  client_siret: '', // vide = particulier
  is_company: false,
  issue_date: new Date().toISOString().slice(0, 10),
  due_date: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().slice(0, 10), // +30j
  line_items: [{ ...EMPTY_LINE }],
  notes: 'Paiement à 30 jours à réception de la facture.\nEn cas de retard, des pénalités de retard au taux de 3 fois le taux légal seront appliquées (article L441-10 du Code de commerce).',
};

/* ---------- Money helpers ---------- */
const eurFmt = (cents) => (cents / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
// "12,50" / "12.50" / "12" → cents (1250)
const parseEurToCents = (str) => {
  if (typeof str === 'number') return Math.round(str * 100);
  const s = String(str ?? '').trim().replace(',', '.').replace(/[^0-9.]/g, '');
  if (!s) return 0;
  const n = Number.parseFloat(s);
  if (Number.isNaN(n) || n < 0) return 0;
  return Math.round(n * 100);
};

const computeTotals = (items) => {
  const subtotal = items.reduce((sum, it) => {
    const q = Number(it.quantity) || 0;
    const pu = Number(it.unit_price_cents) || 0;
    return sum + q * pu;
  }, 0);
  return { subtotal_cents: subtotal, total_cents: subtotal }; // TVA = 0 (franchise)
};

/* ===========================================================
 *  Main view
 * =========================================================== */
export default function InvoicesView({ adminEmail, pushToast }) {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // null | {} | invoice
  const [filterStatus, setFilterStatus] = useState('all'); // all | draft | sent | paid | cancelled
  const [search, setSearch] = useState('');
  const [generating, setGenerating] = useState(null); // id de la facture en cours de PDF

  /* ---------- Fetch + realtime ---------- */
  const loadInvoices = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('invoices')
      .select('*')
      .order('issue_date', { ascending: false })
      .order('created_at', { ascending: false });
    if (error) {
      pushToast?.({ kind: 'error', text: `Erreur chargement : ${error.message}` });
    } else {
      setInvoices(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadInvoices();
    const channel = supabase
      .channel('invoices-admin')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'invoices' }, () => {
        loadInvoices();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- Stats ---------- */
  const stats = useMemo(() => {
    const totalDraft = invoices.filter((i) => i.status === 'draft').length;
    const totalSent = invoices.filter((i) => i.status === 'sent').length;
    const totalPaid = invoices.filter((i) => i.status === 'paid').length;
    const sumPaid = invoices
      .filter((i) => i.status === 'paid')
      .reduce((s, i) => s + (i.total_cents || 0), 0);
    const sumPending = invoices
      .filter((i) => i.status === 'sent')
      .reduce((s, i) => s + (i.total_cents || 0), 0);
    return { totalDraft, totalSent, totalPaid, sumPaid, sumPending };
  }, [invoices]);

  /* ---------- Filtered list ---------- */
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((i) => {
      if (filterStatus !== 'all' && i.status !== filterStatus) return false;
      if (q) {
        const hay = `${i.invoice_number} ${i.client_name} ${i.client_email || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [invoices, filterStatus, search]);

  /* ---------- CRUD actions ---------- */
  const saveInvoice = async (form) => {
    const items = form.line_items
      .map((it) => ({
        description: (it.description || '').trim(),
        quantity: Number(it.quantity) || 0,
        unit_price_cents: Number(it.unit_price_cents) || 0,
      }))
      .filter((it) => it.description && it.quantity > 0);

    if (items.length === 0) {
      pushToast?.({ kind: 'error', text: 'Ajoute au moins une ligne avec description + quantité.' });
      return false;
    }

    const totals = computeTotals(items);

    const payload = {
      client_name: form.client_name.trim(),
      client_email: form.client_email?.trim() || null,
      client_address: form.client_address.trim(),
      client_siret: form.is_company && form.client_siret?.trim() ? form.client_siret.trim() : null,
      issue_date: form.issue_date,
      due_date: form.due_date || null,
      line_items: items,
      subtotal_cents: totals.subtotal_cents,
      total_cents: totals.total_cents,
      notes: form.notes?.trim() || null,
    };

    if (form.id) {
      // Update (drafts only — interdit côté UI sinon)
      const { error } = await supabase.from('invoices').update(payload).eq('id', form.id);
      if (error) {
        pushToast?.({ kind: 'error', text: `Erreur : ${error.message}` });
        return false;
      }
      pushToast?.({ kind: 'success', text: 'Facture mise à jour' });
    } else {
      // Création : on demande un nouveau numéro à la DB (atomique)
      const { data: numData, error: numErr } = await supabase.rpc('next_invoice_number', {
        target_year: new Date(form.issue_date).getFullYear(),
      });
      if (numErr) {
        pushToast?.({ kind: 'error', text: `Erreur numérotation : ${numErr.message}` });
        return false;
      }
      const { error } = await supabase.from('invoices').insert({
        ...payload,
        invoice_number: numData,
        status: 'draft',
        created_by: adminEmail,
      });
      if (error) {
        pushToast?.({ kind: 'error', text: `Erreur création : ${error.message}` });
        return false;
      }
      pushToast?.({ kind: 'success', text: `Brouillon créé — ${numData}` });
    }
    return true;
  };

  const updateStatus = async (invoice, newStatus) => {
    const patch = { status: newStatus };
    if (newStatus === 'paid') patch.paid_at = new Date().toISOString();
    if (newStatus === 'cancelled') patch.cancelled_at = new Date().toISOString();

    const { error } = await supabase.from('invoices').update(patch).eq('id', invoice.id);
    if (error) {
      pushToast?.({ kind: 'error', text: `Erreur : ${error.message}` });
    } else {
      pushToast?.({ kind: 'success', text: `Statut → ${STATUS_META[newStatus].label}` });
    }
  };

  const deleteInvoice = async (invoice) => {
    if (invoice.status !== 'draft') {
      pushToast?.({ kind: 'error', text: 'Seuls les brouillons peuvent être supprimés. Annule la facture à la place.' });
      return;
    }
    if (!window.confirm(`Supprimer le brouillon ${invoice.invoice_number} ?`)) return;
    const { error } = await supabase.from('invoices').delete().eq('id', invoice.id);
    if (error) {
      pushToast?.({ kind: 'error', text: `Erreur : ${error.message}` });
    } else {
      pushToast?.({ kind: 'success', text: 'Brouillon supprimé' });
    }
  };

  const duplicateInvoice = (invoice) => {
    setEditing({
      ...EMPTY_INVOICE,
      client_name: invoice.client_name,
      client_email: invoice.client_email || '',
      client_address: invoice.client_address,
      client_siret: invoice.client_siret || '',
      is_company: !!invoice.client_siret,
      line_items: (invoice.line_items || []).map((it) => ({ ...it })),
      notes: invoice.notes || EMPTY_INVOICE.notes,
    });
  };

  /* ---------- PDF (lazy import jsPDF) ---------- */
  const downloadPdf = async (invoice) => {
    setGenerating(invoice.id);
    try {
      const { generateInvoicePdf } = await import('../../src/lib/invoicePdf');
      await generateInvoicePdf(invoice);
      pushToast?.({ kind: 'success', text: `PDF ${invoice.invoice_number} téléchargé` });
    } catch (err) {
      console.error('[invoicePdf] failed', err);
      pushToast?.({ kind: 'error', text: 'Erreur génération PDF' });
    } finally {
      setGenerating(null);
    }
  };

  /* ---------- Render ---------- */
  return (
    <div className="space-y-6">
      <style>{`
        .inv-input {
          width: 100%;
          padding: 0.55rem 0.8rem;
          border-radius: 0.5rem;
          border: 1px solid rgb(214 211 209);
          background: white;
          color: rgb(41 37 36);
          font-size: 0.95rem;
        }
        .inv-input:focus {
          outline: none;
          border-color: rgb(202 138 4);
          box-shadow: 0 0 0 3px rgb(234 179 8 / 0.15);
        }
        .dark .inv-input {
          background: rgb(41 37 36);
          border-color: rgb(68 64 60);
          color: rgb(245 245 244);
        }
      `}</style>

      {/* Stats header */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard icon={Pencil}      label="Brouillons"   value={stats.totalDraft} accent="stone" />
        <StatCard icon={Send}        label="Envoyées"     value={stats.totalSent}  accent="blue"
                  hint={stats.sumPending > 0 ? `${eurFmt(stats.sumPending)} en attente` : null} />
        <StatCard icon={CheckCircle2} label="Payées"      value={stats.totalPaid}  accent="emerald" />
        <StatCard icon={Receipt}     label="Total encaissé" value={eurFmt(stats.sumPaid)} accent="yellow" />
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <FilterChip active={filterStatus === 'all'}       onClick={() => setFilterStatus('all')}      label="Toutes" />
          <FilterChip active={filterStatus === 'draft'}     onClick={() => setFilterStatus('draft')}    label="Brouillons" />
          <FilterChip active={filterStatus === 'sent'}      onClick={() => setFilterStatus('sent')}     label="Envoyées" />
          <FilterChip active={filterStatus === 'paid'}      onClick={() => setFilterStatus('paid')}     label="Payées" />
          <FilterChip active={filterStatus === 'cancelled'} onClick={() => setFilterStatus('cancelled')} label="Annulées" />
        </div>
        <div className="flex gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher (n°, client...)"
            className="inv-input max-w-xs"
          />
          <button
            onClick={() => setEditing({ ...EMPTY_INVOICE })}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-900 text-white hover:bg-emerald-800 font-semibold shadow-md whitespace-nowrap press"
          >
            <Plus size={18} />
            Nouvelle facture
          </button>
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-stone-500">
          <Loader2 size={32} className="animate-spin mb-3" />
          Chargement des factures…
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-stone-300 dark:border-stone-700 p-12 text-center">
          <FileText size={40} className="mx-auto mb-3 text-stone-400" />
          <p className="text-stone-600 dark:text-stone-400 mb-4">
            {invoices.length === 0 ? 'Aucune facture pour l\'instant.' : 'Aucune facture ne correspond aux filtres.'}
          </p>
          {invoices.length === 0 && (
            <button
              onClick={() => setEditing({ ...EMPTY_INVOICE })}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-900 text-white hover:bg-emerald-800 font-semibold press"
            >
              <Plus size={18} />
              Créer la première
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-2">
          {filtered.map((inv) => (
            <InvoiceRow
              key={inv.id}
              invoice={inv}
              onEdit={() => setEditing(inv)}
              onDuplicate={() => duplicateInvoice(inv)}
              onDelete={() => deleteInvoice(inv)}
              onUpdateStatus={(s) => updateStatus(inv, s)}
              onDownload={() => downloadPdf(inv)}
              generating={generating === inv.id}
            />
          ))}
        </div>
      )}

      {/* Editor modal */}
      {editing && (
        <InvoiceEditor
          invoice={editing}
          onClose={() => setEditing(null)}
          onSave={async (form) => {
            const ok = await saveInvoice(form);
            if (ok) setEditing(null);
          }}
        />
      )}
    </div>
  );
}

/* ===========================================================
 *  Sub-components
 * =========================================================== */
function StatCard({ icon: Icon, label, value, accent, hint }) {
  const accents = {
    emerald: 'text-emerald-700 bg-emerald-50 dark:bg-emerald-900/20 dark:text-emerald-300',
    yellow:  'text-yellow-700 bg-yellow-50 dark:bg-yellow-900/20 dark:text-yellow-300',
    stone:   'text-stone-700 bg-stone-100 dark:bg-stone-800 dark:text-stone-200',
    blue:    'text-blue-700 bg-blue-50 dark:bg-blue-900/20 dark:text-blue-300',
  };
  return (
    <div className="rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 p-4 flex items-center gap-3">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${accents[accent]}`}>
        <Icon size={20} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-xs text-stone-500 dark:text-stone-400 truncate">{label}</div>
        <div className="text-lg font-bold text-stone-900 dark:text-stone-100 truncate">{value}</div>
        {hint && <div className="text-xs text-stone-500 mt-0.5 truncate">{hint}</div>}
      </div>
    </div>
  );
}

function FilterChip({ active, onClick, label }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
        active
          ? 'bg-emerald-900 text-white border-emerald-900 dark:bg-yellow-400 dark:text-stone-900 dark:border-yellow-400'
          : 'bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-200 border-stone-300 dark:border-stone-600 hover:border-emerald-500'
      }`}
    >
      {label}
    </button>
  );
}

function InvoiceRow({ invoice: inv, onEdit, onDuplicate, onDelete, onUpdateStatus, onDownload, generating }) {
  const meta = STATUS_META[inv.status] || STATUS_META.draft;
  const isDraft = inv.status === 'draft';

  return (
    <div className="rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="font-mono text-sm font-semibold text-stone-900 dark:text-stone-100">
              {inv.invoice_number}
            </span>
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold rounded-full border ${meta.cls}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
              {meta.label}
            </span>
            {inv.client_siret && (
              <span className="inline-flex items-center gap-1 text-xs text-stone-500" title="Client société">
                <Building2 size={12} />
              </span>
            )}
          </div>
          <div className="text-base font-medium text-stone-800 dark:text-stone-100 truncate">
            {inv.client_name}
          </div>
          <div className="flex items-center gap-3 mt-1 text-xs text-stone-500 dark:text-stone-400 flex-wrap">
            <span>Émise le {new Date(inv.issue_date).toLocaleDateString('fr-FR')}</span>
            {inv.due_date && <span>· Échéance {new Date(inv.due_date).toLocaleDateString('fr-FR')}</span>}
            {inv.paid_at && <span className="text-emerald-700 dark:text-emerald-400">· Payée le {new Date(inv.paid_at).toLocaleDateString('fr-FR')}</span>}
          </div>
        </div>

        <div className="text-right shrink-0">
          <div className="text-lg font-bold text-emerald-900 dark:text-yellow-400">
            {eurFmt(inv.total_cents || 0)}
          </div>
          <div className="text-xs text-stone-500">net à payer</div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-1.5 mt-3 pt-3 border-t border-stone-100 dark:border-stone-700">
        <button
          onClick={onDownload}
          disabled={generating}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg bg-emerald-900 text-white hover:bg-emerald-800 font-semibold disabled:opacity-60 press"
        >
          {generating ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
          PDF
        </button>

        {isDraft && (
          <button
            onClick={onEdit}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border border-stone-300 dark:border-stone-600 hover:border-emerald-500 text-stone-700 dark:text-stone-200 press"
          >
            <Pencil size={14} />
            Éditer
          </button>
        )}

        <button
          onClick={onDuplicate}
          title="Dupliquer dans un nouveau brouillon"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border border-stone-300 dark:border-stone-600 hover:border-yellow-500 text-stone-700 dark:text-stone-200 press"
        >
          <Copy size={14} />
          Dupliquer
        </button>

        {isDraft && (
          <button
            onClick={() => onUpdateStatus('sent')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border border-blue-300 text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-900/20 press"
          >
            <Send size={14} />
            Marquer envoyée
          </button>
        )}
        {inv.status === 'sent' && (
          <button
            onClick={() => onUpdateStatus('paid')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 press"
          >
            <CheckCircle2 size={14} />
            Marquer payée
          </button>
        )}
        {(inv.status === 'sent' || inv.status === 'draft') && (
          <button
            onClick={() => {
              if (window.confirm(`Annuler la facture ${inv.invoice_number} ?\n\nElle restera dans l'historique mais ne pourra plus être modifiée.`)) {
                onUpdateStatus('cancelled');
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border border-stone-300 dark:border-stone-600 text-stone-700 dark:text-stone-200 hover:border-red-500 hover:text-red-600 press"
          >
            <Ban size={14} />
            Annuler
          </button>
        )}

        <div className="flex-1" />

        {isDraft && (
          <button
            onClick={onDelete}
            title="Supprimer le brouillon"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-stone-300 dark:border-stone-600 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 press"
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>
    </div>
  );
}

/* ===========================================================
 *  Editor modal
 * =========================================================== */
function InvoiceEditor({ invoice, onClose, onSave }) {
  const [form, setForm] = useState(() => ({
    id: invoice.id,
    client_name: invoice.client_name || '',
    client_email: invoice.client_email || '',
    client_address: invoice.client_address || '',
    client_siret: invoice.client_siret || '',
    is_company: invoice.is_company ?? !!invoice.client_siret,
    issue_date: invoice.issue_date || EMPTY_INVOICE.issue_date,
    due_date: invoice.due_date || EMPTY_INVOICE.due_date,
    line_items: invoice.line_items?.length ? invoice.line_items.map((it) => ({ ...it })) : [{ ...EMPTY_LINE }],
    notes: invoice.notes ?? EMPTY_INVOICE.notes,
  }));
  const [saving, setSaving] = useState(false);

  const readOnly = invoice.status && invoice.status !== 'draft';

  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const updateLine = (idx, patch) => {
    setForm((f) => ({
      ...f,
      line_items: f.line_items.map((it, i) => (i === idx ? { ...it, ...patch } : it)),
    }));
  };
  const addLine = () => setForm((f) => ({ ...f, line_items: [...f.line_items, { ...EMPTY_LINE }] }));
  const removeLine = (idx) =>
    setForm((f) => ({
      ...f,
      line_items: f.line_items.length === 1 ? [{ ...EMPTY_LINE }] : f.line_items.filter((_, i) => i !== idx),
    }));

  const totals = useMemo(() => computeTotals(form.line_items), [form.line_items]);

  const valid =
    !readOnly &&
    form.client_name.trim().length > 0 &&
    form.client_address.trim().length > 0 &&
    form.line_items.some((it) => it.description.trim() && Number(it.quantity) > 0) &&
    (!form.is_company || form.client_siret.trim().length > 0);

  const submit = async (e) => {
    e.preventDefault();
    if (!valid || saving) return;
    setSaving(true);
    await onSave(form);
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm p-2 md:p-6 overflow-y-auto">
      <div className="bg-white dark:bg-stone-900 rounded-2xl shadow-2xl w-full max-w-3xl my-4 md:my-8">
        {/* Header */}
        <div className="flex items-center justify-between p-4 md:p-5 border-b border-stone-200 dark:border-stone-700 sticky top-0 bg-white dark:bg-stone-900 rounded-t-2xl z-10">
          <div>
            <h3 className="text-lg md:text-xl font-serif font-bold text-emerald-900 dark:text-yellow-400">
              {form.id ? `Éditer ${invoice.invoice_number || 'la facture'}` : 'Nouvelle facture'}
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              {readOnly
                ? 'Lecture seule (la facture n\'est plus un brouillon)'
                : 'Le numéro sera attribué automatiquement à l\'enregistrement'}
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-500">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={submit} className="p-4 md:p-5 space-y-5">
          {/* Type client */}
          <div className="flex gap-2">
            <ClientTypeBtn
              active={!form.is_company}
              onClick={() => setField('is_company', false)}
              icon={User}
              label="Particulier"
              disabled={readOnly}
            />
            <ClientTypeBtn
              active={form.is_company}
              onClick={() => setField('is_company', true)}
              icon={Building2}
              label="Société"
              disabled={readOnly}
            />
          </div>

          {/* Client info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Field label={form.is_company ? "Raison sociale" : "Nom complet"} required>
              <input
                type="text"
                disabled={readOnly}
                value={form.client_name}
                onChange={(e) => setField('client_name', e.target.value)}
                className="inv-input"
                placeholder={form.is_company ? "Entreprise SARL" : "Mehdi Alami"}
              />
            </Field>
            <Field label="Email" hint="optionnel">
              <input
                type="email"
                disabled={readOnly}
                value={form.client_email}
                onChange={(e) => setField('client_email', e.target.value)}
                className="inv-input"
                placeholder="contact@exemple.com"
              />
            </Field>
            <Field label="Adresse complète" required hint="ligne 1, code postal, ville">
              <textarea
                rows={2}
                disabled={readOnly}
                value={form.client_address}
                onChange={(e) => setField('client_address', e.target.value)}
                className="inv-input"
                placeholder={"7 Rue de l'Exemple\n06000 Nice"}
              />
            </Field>
            {form.is_company && (
              <Field label="SIRET" required hint="14 chiffres">
                <input
                  type="text"
                  disabled={readOnly}
                  value={form.client_siret}
                  onChange={(e) => setField('client_siret', e.target.value.replace(/[^\d ]/g, ''))}
                  className="inv-input font-mono"
                  placeholder="123 456 789 00012"
                  maxLength={20}
                />
              </Field>
            )}
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date d'émission" required>
              <input
                type="date"
                disabled={readOnly}
                value={form.issue_date}
                onChange={(e) => setField('issue_date', e.target.value)}
                className="inv-input"
              />
            </Field>
            <Field label="Date d'échéance" hint="par défaut +30j">
              <input
                type="date"
                disabled={readOnly}
                value={form.due_date}
                onChange={(e) => setField('due_date', e.target.value)}
                className="inv-input"
              />
            </Field>
          </div>

          {/* Lignes */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-semibold text-stone-700 dark:text-stone-300">
                Prestations <span className="text-red-500">*</span>
              </label>
              {!readOnly && (
                <button
                  type="button"
                  onClick={addLine}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-lg border border-stone-300 dark:border-stone-600 hover:border-emerald-500 text-stone-700 dark:text-stone-200 press"
                >
                  <Plus size={12} />
                  Ajouter une ligne
                </button>
              )}
            </div>
            <div className="space-y-2">
              {form.line_items.map((it, idx) => (
                <LineEditor
                  key={idx}
                  line={it}
                  onChange={(patch) => updateLine(idx, patch)}
                  onRemove={() => removeLine(idx)}
                  readOnly={readOnly}
                  canRemove={form.line_items.length > 1}
                />
              ))}
            </div>
          </div>

          {/* Récap totaux */}
          <div className="rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/50 p-4">
            <div className="flex justify-between text-sm text-stone-600 dark:text-stone-400 mb-1">
              <span>Sous-total HT</span>
              <span>{eurFmt(totals.subtotal_cents)}</span>
            </div>
            <div className="flex justify-between text-sm text-stone-500 dark:text-stone-400 mb-2 italic">
              <span>TVA (non applicable, art. 293 B du CGI)</span>
              <span>0,00 €</span>
            </div>
            <div className="flex justify-between text-lg font-bold text-emerald-900 dark:text-yellow-400 pt-2 border-t border-stone-200 dark:border-stone-700">
              <span>Net à payer</span>
              <span>{eurFmt(totals.total_cents)}</span>
            </div>
          </div>

          {/* Notes / conditions */}
          <Field label="Conditions de paiement / notes" hint="apparaîtront en bas du PDF">
            <textarea
              rows={4}
              disabled={readOnly}
              value={form.notes}
              onChange={(e) => setField('notes', e.target.value)}
              className="inv-input text-sm"
              placeholder="Paiement à 30 jours par virement bancaire à..."
            />
          </Field>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-2 pt-4 border-t border-stone-200 dark:border-stone-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-stone-300 dark:border-stone-600 text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 press"
            >
              {readOnly ? 'Fermer' : 'Annuler'}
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

function ClientTypeBtn({ active, onClick, icon: Icon, label, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border font-semibold text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
        active
          ? 'bg-emerald-900 text-white border-emerald-900 dark:bg-yellow-400 dark:text-stone-900 dark:border-yellow-400'
          : 'bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-200 border-stone-300 dark:border-stone-600 hover:border-emerald-500'
      }`}
    >
      <Icon size={16} />
      {label}
    </button>
  );
}

function LineEditor({ line, onChange, onRemove, readOnly, canRemove }) {
  // unit_price est stocké en cents — on affiche en euros pour l'utilisateur
  const [priceStr, setPriceStr] = useState(((line.unit_price_cents || 0) / 100).toString().replace('.', ','));

  const handlePriceChange = (val) => {
    setPriceStr(val);
    onChange({ unit_price_cents: parseEurToCents(val) });
  };

  const lineTotal = (Number(line.quantity) || 0) * (Number(line.unit_price_cents) || 0);

  return (
    <div className="grid grid-cols-12 gap-2 items-start">
      <div className="col-span-12 md:col-span-6">
        <input
          type="text"
          disabled={readOnly}
          value={line.description}
          onChange={(e) => onChange({ description: e.target.value })}
          className="inv-input"
          placeholder="Désignation de la prestation"
        />
      </div>
      <div className="col-span-3 md:col-span-1">
        <input
          type="number"
          min="0"
          step="1"
          disabled={readOnly}
          value={line.quantity}
          onChange={(e) => onChange({ quantity: Number(e.target.value) || 0 })}
          className="inv-input text-center"
          placeholder="Qté"
        />
      </div>
      <div className="col-span-4 md:col-span-2">
        <input
          type="text"
          inputMode="decimal"
          disabled={readOnly}
          value={priceStr}
          onChange={(e) => handlePriceChange(e.target.value)}
          className="inv-input text-right"
          placeholder="0,00"
        />
      </div>
      <div className="col-span-4 md:col-span-2 text-right text-sm self-center font-semibold text-stone-700 dark:text-stone-200 px-2">
        {eurFmt(lineTotal)}
      </div>
      <div className="col-span-1 self-center">
        {!readOnly && canRemove && (
          <button
            type="button"
            onClick={onRemove}
            title="Supprimer la ligne"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 press"
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>
    </div>
  );
}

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
