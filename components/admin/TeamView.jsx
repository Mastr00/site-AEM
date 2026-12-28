import React, { useEffect, useState } from 'react';
import { supabase } from '../../src/lib/supabase';
import { inputCls, primaryBtn, secondaryBtn } from '../../src/lib/admin';
import { LabeledField, Loading, Modal, Title, listCls } from './AdminUi';

const ROLES = { owner: 'Responsable', admin: 'Admin' };

/** Comptes admin. Réservé aux responsables, ici comme dans la base. */
export default function TeamView({ me, pushToast }) {
  const [admins, setAdmins] = useState(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ full_name: '', email: '', role: 'admin' });

  const load = async () => {
    const { data, error } = await supabase.from('admin_users').select('*').order('created_at');
    if (error) pushToast({ kind: 'error', text: `Erreur chargement : ${error.message}` });
    setAdmins(data || []);
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);

  const run = async (query, success) => {
    const { error } = await query;
    if (error) {
      const text = error.message.includes('last_owner') ? 'Il doit rester au moins un responsable actif.'
        : error.code === '23505' ? 'Cette adresse a déjà un compte.' : `Erreur : ${error.message}`;
      pushToast({ kind: 'error', text });
      return false;
    }
    pushToast({ kind: 'success', text: success });
    await load();
    return true;
  };

  const add = async (e) => {
    e.preventDefault();
    const row = { full_name: form.full_name.trim(), email: form.email.trim().toLowerCase(), role: form.role };
    if (await run(supabase.from('admin_users').insert(row), `Compte créé pour ${row.full_name}`)) {
      setAdding(false);
      setForm({ full_name: '', email: '', role: 'admin' });
    }
  };
  const toggleActive = (a) => {
    if (a.active && !window.confirm(`Retirer l'accès de ${a.full_name} ? Son historique reste dans le journal.`)) return;
    run(supabase.from('admin_users').update({ active: !a.active }).eq('email', a.email), a.active ? 'Accès retiré' : 'Accès rétabli');
  };
  const changeRole = (a, role) => run(supabase.from('admin_users').update({ role }).eq('email', a.email), 'Rôle modifié');

  if (!admins) return <Loading />;
  return (
    <>
      <Title
        sub="Chaque personne se connecte avec sa propre adresse email. Un responsable gère les comptes et lit tout le journal. Un admin gère le reste."
        action={<button onClick={() => setAdding(true)} className={primaryBtn}>Ajouter un admin</button>}
      >
        Équipe
      </Title>
      <ul className={listCls}>
        {admins.map((a) => {
          const isMe = a.email === me.email;
          return (
            <li key={a.email} className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className={`min-w-0 ${a.active ? '' : 'opacity-60'}`}>
                <p className="font-semibold text-stone-800 dark:text-stone-100">{a.full_name}{isMe && ' (toi)'}{!a.active && ', accès retiré'}</p>
                <p className="text-sm text-stone-600 dark:text-stone-300 break-all">{a.email}</p>
              </div>
              <div className="flex gap-2">
                <select value={a.role} disabled={isMe || !a.active} onChange={(e) => changeRole(a, e.target.value)} aria-label={`Rôle de ${a.full_name}`} className={`${inputCls} !w-auto disabled:opacity-60`}>
                  {Object.entries(ROLES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
                {!isMe && <button onClick={() => toggleActive(a)} className={secondaryBtn}>{a.active ? 'Retirer l\'accès' : 'Rétablir l\'accès'}</button>}
              </div>
            </li>
          );
        })}
      </ul>

      {adding && (
        <Modal title="Ajouter un admin" onClose={() => setAdding(false)}>
          <form onSubmit={add} className="space-y-4">
            <LabeledField label="Prénom et nom"><input required maxLength={100} value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className={inputCls} /></LabeledField>
            <LabeledField label="Email personnel"><input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputCls} /></LabeledField>
            <LabeledField label="Rôle">
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className={inputCls}>
                <option value="admin">Admin : gère le contenu, les candidatures et les membres</option>
                <option value="owner">Responsable : gère aussi les comptes et lit tout le journal</option>
              </select>
            </LabeledField>
            <p className="text-sm text-stone-600 dark:text-stone-300">Aucun email ne part automatiquement. Dis à la personne d'aller sur {window.location.host}/admin et d'entrer cette adresse.</p>
            <button type="submit" className={primaryBtn}>Créer le compte</button>
          </form>
        </Modal>
      )}
    </>
  );
}
