import React, { useEffect, useState } from 'react';
import { supabase } from '../../src/lib/supabase';
import { inputCls, secondaryBtn } from '../../src/lib/admin';
import { Empty, Loading, Title, listCls } from './AdminUi';

const PAGE = 100;
const ENTITIES = {
  events: "l'événement", membership_applications: 'la candidature', newsletter_subscribers: "l'abonné",
  newsletter_campaigns: 'la campagne', invoices: 'la facture', members: 'le membre', member_fees: 'la cotisation',
  contact_messages: 'le message', event_registrations: "l'inscription", admin_users: 'le compte admin',
};
const VERBS = { insert: 'a ajouté', update: 'a modifié', delete: 'a supprimé', send: 'a envoyé' };
const STATUSES = {
  pending: 'à traiter', contacted: 'contacté', accepted: 'accepté', rejected: 'refusé', archived: 'archivé',
  draft: 'brouillon', sent: 'envoyé', paid: 'payé', cancelled: 'annulé', sending: "en cours d'envoi", failed: 'échoué',
};
const FIELDS = {
  title: 'titre', description: 'description', date_label: 'date affichée', event_date: 'date', start_time: 'début', end_time: 'fin',
  location: 'lieu', tag: 'étiquette', category: 'catégorie', cover_image: 'image', gallery: 'photos', image_bg: 'fond',
  capacity: 'places', registration_open: 'inscriptions', notes: 'notes', first_name: 'prénom', last_name: 'nom', email: 'email',
  phone: 'téléphone', institution: 'établissement', role: 'rôle', full_name: 'nom', subject: 'objet', preheader: 'aperçu', body_markdown: 'texte',
};

function describe({ action, entity, label, details: d }) {
  if (action === 'login') return "s'est connecté(e)";
  if (action === 'logout') return "s'est déconnecté(e)";
  if (action === 'export') return `a exporté : ${d?.note || 'une liste'}`;
  const target = `${ENTITIES[entity] || entity}${label ? ` « ${label} »` : ''}`;
  if (entity === 'member_fees') return `${action === 'insert' ? 'a noté comme payée' : 'a retiré'} ${target}${d?.year ? `, année ${d.year}` : ''}`;
  if (entity === 'contact_messages' && action === 'update') return `a changé le suivi : ${target}`;
  if (entity === 'admin_users' && d && 'active' in d) return `${d.active ? "a rétabli l'accès" : "a retiré l'accès"} : « ${label} »`;
  if (entity === 'events' && d && 'published' in d) return `${d.published ? 'a publié' : 'a masqué'} ${target}`;
  return `${VERBS[action] || action} ${target}`;
}

function detail({ action, details: d }) {
  if (action === 'login') return d?.note ? `Motif : ${d.note}` : null;
  if (!d) return null;
  const parts = [];
  if (d.to) parts.push(`${STATUSES[d.from] || d.from} → ${STATUSES[d.to] || d.to}`);
  const fields = (d.fields || []).map((f) => FIELDS[f]).filter(Boolean);
  if (fields.length) parts.push(`Champs modifiés : ${[...new Set(fields)].join(', ')}`);
  return parts.join('. ') || null;
}

/** Journal en lecture seule. Personne ne peut le modifier depuis le site. */
export default function JournalView({ me, pushToast }) {
  const isOwner = me.role === 'owner';
  const [rows, setRows] = useState(null);
  const [admins, setAdmins] = useState([]);
  const [who, setWho] = useState('');
  const [what, setWhat] = useState('');
  const [hasMore, setHasMore] = useState(false);

  const load = async (before) => {
    let q = supabase.from('admin_activity_log').select('*').order('id', { ascending: false }).limit(PAGE);
    if (who) q = q.eq('actor_email', who);
    if (what) q = q.in('action', what === 'access' ? ['login', 'logout'] : what === 'delete' ? ['delete'] : ['export', 'send']);
    if (before) q = q.lt('id', before);
    const { data, error } = await q;
    if (error) pushToast({ kind: 'error', text: `Erreur chargement : ${error.message}` });
    setRows((prev) => [...(before && prev ? prev : []), ...(data || [])]);
    setHasMore((data || []).length === PAGE);
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [who, what]);
  useEffect(() => {
    supabase.from('admin_users').select('email, full_name').then(({ data }) => setAdmins(data || []));
  }, []);

  if (!rows) return <Loading />;
  const names = Object.fromEntries(admins.map((a) => [a.email, a.full_name]));
  return (
    <>
      <Title sub="Connexions et actions des 12 derniers mois. Personne ne peut modifier ce journal depuis le site.">
        {isOwner ? 'Journal' : 'Mon activité'}
      </Title>
      <div className="flex flex-wrap gap-3 mb-5">
        {isOwner && (
          <select value={who} onChange={(e) => setWho(e.target.value)} aria-label="Personne" className={`${inputCls} !w-auto`}>
            <option value="">Toute l'équipe</option>
            {admins.map((a) => <option key={a.email} value={a.email}>{a.full_name}</option>)}
          </select>
        )}
        <select value={what} onChange={(e) => setWhat(e.target.value)} aria-label="Type d'action" className={`${inputCls} !w-auto`}>
          <option value="">Toutes les actions</option>
          <option value="access">Connexions</option>
          <option value="delete">Suppressions</option>
          <option value="out">Exports et envois</option>
        </select>
      </div>
      {rows.length === 0 ? <Empty>Rien à afficher.</Empty> : (
        <ul className={listCls}>
          {rows.map((r) => (
            <li key={r.id} className="px-4 py-3 grid sm:grid-cols-[11rem_1fr] gap-x-4 gap-y-1">
              <time dateTime={r.created_at} className="text-sm text-stone-500 dark:text-stone-400 tabular-nums">
                {new Date(r.created_at).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </time>
              <div className="min-w-0 break-words">
                <p className="text-stone-800 dark:text-stone-100"><strong>{names[r.actor_email] || r.actor_email}</strong> {describe(r)}</p>
                {detail(r) && <p className="text-sm text-stone-600 dark:text-stone-300">{detail(r)}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
      {hasMore && <button onClick={() => load(rows[rows.length - 1].id)} className={`${secondaryBtn} mt-5`}>Afficher la suite</button>}
    </>
  );
}
