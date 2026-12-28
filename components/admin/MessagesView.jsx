import React, { useEffect, useState } from 'react';
import { supabase } from '../../src/lib/supabase';
import { dangerBtn, primaryBtn, secondaryBtn } from '../../src/lib/admin';
import { Empty, Loading, Title, listCls } from './AdminUi';

const LANGS = { fr: 'français', en: 'anglais', ar: 'arabe' };
const frDate = (d) => new Date(d).toLocaleString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** Messages du formulaire de contact. `refreshKey` change quand la base signale du nouveau. */
export default function MessagesView({ pushToast, refreshKey, onChanged }) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('open');

  const load = async () => {
    const { data, error } = await supabase.from('contact_messages').select('*').order('created_at', { ascending: false });
    if (error) pushToast({ kind: 'error', text: `Erreur chargement : ${error.message}` });
    else setMessages(data || []);
    setLoading(false);
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [refreshKey]);

  const run = async (query, success) => {
    const { error } = await query;
    pushToast(error ? { kind: 'error', text: `Erreur : ${error.message}` } : { kind: 'success', text: success });
    await load();
    onChanged();
  };
  const setHandled = (m, handled) => run(
    supabase.from('contact_messages').update({ handled_at: handled ? new Date().toISOString() : null }).eq('id', m.id),
    handled ? 'Message marqué comme traité' : 'Message remis à traiter',
  );
  const remove = (m) => {
    if (window.confirm(`Supprimer définitivement le message de ${m.first_name} ${m.last_name} ?`)) {
      run(supabase.from('contact_messages').delete().eq('id', m.id), 'Message supprimé');
    }
  };

  if (loading) return <Loading />;
  const open = messages.filter((m) => !m.handled_at);
  const handled = messages.filter((m) => m.handled_at);
  const shown = tab === 'open' ? open : handled;

  return (
    <>
      <Title sub="Les messages envoyés depuis la page Contact.">Messages</Title>
      <div className="flex gap-2 mb-5">
        <button onClick={() => setTab('open')} className={tab === 'open' ? primaryBtn : secondaryBtn}>À traiter ({open.length})</button>
        <button onClick={() => setTab('handled')} className={tab === 'handled' ? primaryBtn : secondaryBtn}>Traités ({handled.length})</button>
      </div>

      {shown.length === 0 ? <Empty>{tab === 'open' ? 'Aucun message à traiter.' : 'Aucun message traité.'}</Empty> : (
        <ul className={listCls}>
          {shown.map((m) => (
            <li key={m.id} className="p-5">
              <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 mb-3">
                <p className="font-semibold text-stone-800 dark:text-stone-100">
                  {m.first_name} {m.last_name} <span className="font-normal text-stone-600 dark:text-stone-300 break-all">· {m.email}</span>
                </p>
                <p className="text-sm text-stone-500 dark:text-stone-400">{frDate(m.created_at)}{m.locale && m.locale !== 'fr' && ` · site en ${LANGS[m.locale]}`}</p>
              </div>
              <p dir="auto" className="whitespace-pre-wrap break-words text-stone-700 dark:text-stone-200 leading-relaxed max-w-prose">{m.message}</p>
              {m.handled_at && <p className="mt-3 text-sm text-stone-500 dark:text-stone-400">Traité le {frDate(m.handled_at)}{m.handled_by && ` par ${m.handled_by}`}</p>}
              <div className="flex flex-wrap gap-2 mt-4">
                <a href={`mailto:${m.email}?subject=${encodeURIComponent('Votre message à l\'AEM Nice-PACA')}`} className={secondaryBtn}>Répondre par email</a>
                <button onClick={() => setHandled(m, !m.handled_at)} className={m.handled_at ? secondaryBtn : primaryBtn}>{m.handled_at ? 'Remettre à traiter' : 'Marquer comme traité'}</button>
                <button onClick={() => remove(m)} className={dangerBtn}>Supprimer</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
