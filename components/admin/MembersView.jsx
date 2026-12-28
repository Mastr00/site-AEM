import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../src/lib/supabase';
import { inputCls, primaryBtn, secondaryBtn, dangerBtn, logAdminEvent } from '../../src/lib/admin';
import { downloadCsv } from '../../src/lib/download';
import { Empty, LabeledField, Loading, Modal, Title, listCls } from './AdminUi';

const FIRST_YEAR = 2026;
const EMPTY = { first_name: '', last_name: '', email: '', phone: '', institution: '', active: true };
const frDate = (d) => new Date(d).toLocaleDateString('fr-FR');

/** Membres : candidatures acceptées (ajoutées par la base) et ajouts à la main. */
export default function MembersView({ pushToast }) {
  const thisYear = new Date().getFullYear();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [year, setYear] = useState(thisYear);
  const [filter, setFilter] = useState('active'); // active | paid | unpaid | former
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);

  const load = async () => {
    const { data, error } = await supabase.from('members').select('*, member_fees(year, paid_at)').order('last_name');
    if (error) pushToast({ kind: 'error', text: `Erreur chargement : ${error.message}` });
    else setMembers(data || []);
    setLoading(false);
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);

  const feeOf = (m) => m.member_fees?.find((f) => f.year === year);
  const active = members.filter((m) => m.active);
  const paidCount = active.filter(feeOf).length;

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (filter === 'former' ? m.active : !m.active) return false;
      if (filter === 'paid' && !feeOf(m)) return false;
      if (filter === 'unpaid' && feeOf(m)) return false;
      return !q || `${m.first_name} ${m.last_name} ${m.email} ${m.institution || ''}`.toLowerCase().includes(q);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [members, filter, search, year]);

  const run = async (query, success) => {
    const { error } = await query;
    if (error) {
      pushToast({ kind: 'error', text: error.code === '23505' ? 'Cette adresse email est déjà dans la liste.' : `Erreur : ${error.message}` });
      return false;
    }
    if (success) pushToast({ kind: 'success', text: success });
    await load();
    return true;
  };

  const toggleFee = (m) => {
    if (!feeOf(m)) return run(supabase.from('member_fees').insert({ member_id: m.id, year }), `Cotisation ${year} notée comme payée`);
    if (!window.confirm(`Retirer la cotisation ${year} de ${m.first_name} ${m.last_name} ?`)) return null;
    return run(supabase.from('member_fees').delete().eq('member_id', m.id).eq('year', year), `Cotisation ${year} retirée`);
  };

  const save = async (form) => {
    const payload = {
      first_name: form.first_name.trim(), last_name: form.last_name.trim(), email: form.email.trim().toLowerCase(),
      phone: form.phone?.trim() || null, institution: form.institution?.trim() || null, active: form.active,
    };
    const query = form.id ? supabase.from('members').update(payload).eq('id', form.id) : supabase.from('members').insert(payload);
    if (await run(query, form.id ? 'Fiche mise à jour' : 'Membre ajouté')) setEditing(null);
  };

  const remove = async (m) => {
    if (!window.confirm(`Supprimer définitivement ${m.first_name} ${m.last_name} et ses cotisations ?\n\nSi la personne quitte seulement l'association, décoche plutôt « Membre actif ».`)) return;
    if (await run(supabase.from('members').delete().eq('id', m.id), 'Membre supprimé')) setEditing(null);
  };

  const exportCsv = () => {
    downloadCsv('membres', ['Prénom', 'Nom', 'Email', 'Téléphone', 'Établissement', 'Membre depuis', `Cotisation ${year}`, 'Payée le'],
      shown.map((m) => {
        const fee = feeOf(m);
        return [m.first_name, m.last_name, m.email, m.phone, m.institution, frDate(m.joined_at), fee ? 'Payée' : 'Non payée', fee ? frDate(fee.paid_at) : ''];
      }));
    logAdminEvent('export', `Membres (${shown.length})`);
  };

  if (loading) return <Loading />;

  const years = [];
  for (let y = thisYear + 1; y >= FIRST_YEAR; y--) years.push(y);

  return (
    <>
      <Title
        sub="Une candidature acceptée ajoute la personne ici."
        action={<button onClick={() => setEditing({ ...EMPTY })} className={primaryBtn}>Ajouter un membre</button>}
      >
        {active.length} membre{active.length > 1 ? 's' : ''}, {paidCount} cotisation{paidCount > 1 ? 's' : ''} payée{paidCount > 1 ? 's' : ''} en {year}
      </Title>

      <div className="flex flex-wrap gap-3 mb-5">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nom, email, établissement" aria-label="Rechercher" className={`${inputCls} sm:!w-72`} />
        <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filtrer" className={`${inputCls} !w-auto`}>
          <option value="active">Tous les membres actifs</option>
          <option value="paid">Cotisation payée</option>
          <option value="unpaid">Cotisation non payée</option>
          <option value="former">Anciens membres</option>
        </select>
        <select value={year} onChange={(e) => setYear(Number(e.target.value))} aria-label="Année de cotisation" className={`${inputCls} !w-auto`}>
          {years.map((y) => <option key={y} value={y}>Cotisation {y}</option>)}
        </select>
        <button onClick={exportCsv} disabled={shown.length === 0} className={secondaryBtn}>Exporter ({shown.length})</button>
      </div>

      {shown.length === 0 ? <Empty>Aucun membre dans cette liste.</Empty> : (
        <ul className={listCls}>
          {shown.map((m) => {
            const fee = feeOf(m);
            return (
              <li key={m.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-stone-800 dark:text-stone-100">{m.first_name} {m.last_name}</p>
                  <p className="text-sm text-stone-600 dark:text-stone-300 break-words">
                    <a href={`mailto:${m.email}`} className="hover:underline">{m.email}</a>
                    {m.institution && ` · ${m.institution}`}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => toggleFee(m)}
                    className={`px-3 py-2 rounded-lg text-sm font-semibold border transition-colors ${fee
                      ? 'bg-emerald-900 text-white border-emerald-900'
                      : 'border-red-700 text-red-700 dark:text-red-300 dark:border-red-400 hover:bg-red-50 dark:hover:bg-red-900/20'}`}
                  >
                    {fee ? `Payée le ${frDate(fee.paid_at)}` : `Marquer ${year} payée`}
                  </button>
                  <button onClick={() => setEditing(m)} className={secondaryBtn}>Modifier</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editing && (
        <Modal title={editing.id ? 'Modifier le membre' : 'Ajouter un membre'} onClose={() => setEditing(null)}>
          <MemberForm member={editing} onSave={save} onDelete={() => remove(editing)} />
        </Modal>
      )}
    </>
  );
}

function MemberForm({ member, onSave, onDelete }) {
  const [form, setForm] = useState(member);
  const [saving, setSaving] = useState(false);
  const bind = (key) => ({ value: form[key] || '', onChange: (e) => setForm({ ...form, [key]: e.target.value }), className: inputCls });
  return (
    <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); setSaving(true); await onSave(form); setSaving(false); }}>
      <div className="grid sm:grid-cols-2 gap-4">
        <LabeledField label="Prénom"><input required maxLength={100} {...bind('first_name')} /></LabeledField>
        <LabeledField label="Nom"><input required maxLength={100} {...bind('last_name')} /></LabeledField>
      </div>
      <LabeledField label="Email"><input required type="email" maxLength={254} {...bind('email')} /></LabeledField>
      <LabeledField label="Téléphone (facultatif)"><input maxLength={40} {...bind('phone')} /></LabeledField>
      <LabeledField label="Établissement (facultatif)"><input maxLength={200} {...bind('institution')} /></LabeledField>
      <label className="flex items-center gap-3 text-sm font-semibold text-stone-700 dark:text-stone-200">
        <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="h-5 w-5 accent-emerald-700" />
        Membre actif
      </label>
      <div className="flex justify-between gap-3 pt-2">
        {form.id ? <button type="button" onClick={onDelete} className={dangerBtn}>Supprimer</button> : <span />}
        <button type="submit" disabled={saving} className={primaryBtn}>Enregistrer</button>
      </div>
    </form>
  );
}
