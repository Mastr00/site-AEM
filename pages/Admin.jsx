import React, { useEffect, useMemo, useState } from 'react';
import {
  Mail,
  Phone,
  MapPin,
  GraduationCap,
  Calendar,
  Loader2,
  LogOut,
  Search,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  XCircle,
  Archive,
  AlertCircle,
  Download,
  ShieldCheck,
  Save,
  UserX,
  ArrowLeft,
  Trash2,
} from 'lucide-react';
import { supabase, ADMIN_EMAILS, isAdminEmail } from '../src/lib/supabase';

/* ===========================================================
 * Static UI copy (admin-only — single user, hardcoded FR)
 * =========================================================== */
const STATUS = {
  pending:   { label: 'À traiter',   color: 'bg-yellow-100 text-yellow-900 border-yellow-300',  dot: 'bg-yellow-500' },
  contacted: { label: 'Contacté',    color: 'bg-blue-100 text-blue-900 border-blue-300',        dot: 'bg-blue-500' },
  accepted:  { label: 'Accepté',     color: 'bg-emerald-100 text-emerald-900 border-emerald-300', dot: 'bg-emerald-500' },
  rejected:  { label: 'Refusé',      color: 'bg-red-100 text-red-900 border-red-300',           dot: 'bg-red-500' },
  archived:  { label: 'Archivé',     color: 'bg-stone-100 text-stone-700 border-stone-300',     dot: 'bg-stone-400' },
};

const LEVEL_LABELS = {
  l1: 'Licence 1', l2: 'Licence 2', l3: 'Licence 3',
  m1: 'Master 1', m2: 'Master 2', phd: 'Doctorat', other: 'Autre',
};
const REFERRAL_LABELS = {
  instagram: 'Instagram', word: 'Bouche à oreille', friend: 'Ami(e)',
  university: 'Université', search: 'Google', other: 'Autre',
};

/* =========================================================== */

export default function Admin({ navigate }) {
  const [session, setSession] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    // Initial session check
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setChecking(false);
    });
    // Subscribe to auth state changes (login, logout, token refresh)
    const { data: sub } = supabase.auth.onAuthStateChange((_event, sess) => {
      setSession(sess);
      setChecking(false);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  if (checking) return <FullScreen><Loader2 size={32} className="animate-spin text-emerald-600" /></FullScreen>;
  if (!session) return <LoginScreen navigate={navigate} />;
  if (!isAdminEmail(session.user.email))
    return <UnauthorizedScreen email={session.user.email} navigate={navigate} />;

  return <Dashboard session={session} navigate={navigate} />;
}

/* ===========================================================
 * Login (magic link)
 * =========================================================== */
function LoginScreen({ navigate }) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle'); // idle | sending | sent | error
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus('sending');
    setError('');
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: {
        emailRedirectTo: window.location.origin + '/admin',
      },
    });
    if (error) {
      setStatus('error');
      setError(error.message || 'Erreur inconnue');
    } else {
      setStatus('sent');
    }
  };

  return (
    <FullScreen>
      <div className="w-full max-w-md">
        <button
          onClick={() => navigate('home')}
          className="mb-6 inline-flex items-center gap-2 text-sm text-stone-500 hover:text-emerald-900 dark:hover:text-yellow-400 transition-colors"
        >
          <ArrowLeft size={16} />
          Retour à l'accueil
        </button>

        <div className="bg-white dark:bg-stone-800 rounded-2xl shadow-xl border border-stone-200 dark:border-stone-700 p-8 md:p-10">
          <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-900 text-yellow-400 mb-6 mx-auto shadow-lg">
            <ShieldCheck size={32} />
          </div>

          <h1 className="text-2xl md:text-3xl font-serif font-bold text-center text-emerald-900 dark:text-yellow-400 mb-2">
            Espace Admin
          </h1>
          <p className="text-center text-sm text-stone-500 dark:text-stone-400 mb-8">
            AEM Nice-PACA · Gestion des candidatures
          </p>

          {status === 'sent' ? (
            <div className="text-center space-y-4">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 mx-auto">
                <Mail size={32} />
              </div>
              <div>
                <p className="font-bold text-stone-800 dark:text-stone-100 text-lg">Lien envoyé !</p>
                <p className="text-sm text-stone-600 dark:text-stone-300 mt-2">
                  Un email a été envoyé à <strong>{email}</strong>.<br />
                  Clique sur le lien dedans pour te connecter.
                </p>
              </div>
              <p className="text-xs text-stone-400">
                Pense à vérifier les spams. Le lien est valide 1 heure.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-sm font-semibold text-stone-700 dark:text-stone-200 mb-2">
                  Email administrateur
                </label>
                <input
                  id="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  required
                  placeholder="aem.nice.contact@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg border border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              {status === 'error' && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300 flex gap-2 items-start">
                  <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={status === 'sending'}
                className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-emerald-900 hover:bg-emerald-800 text-white font-semibold rounded-lg shadow-lg transition-all disabled:opacity-60 press"
              >
                {status === 'sending' ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Envoi...
                  </>
                ) : (
                  <>
                    <Mail size={18} />
                    Recevoir le lien de connexion
                  </>
                )}
              </button>

              <p className="text-xs text-stone-400 text-center pt-2">
                Seuls les emails autorisés peuvent se connecter.
              </p>
            </form>
          )}
        </div>
      </div>
    </FullScreen>
  );
}

/* ===========================================================
 * Unauthorized (logged in but not admin)
 * =========================================================== */
function UnauthorizedScreen({ email, navigate }) {
  return (
    <FullScreen>
      <div className="w-full max-w-md text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-red-100 dark:bg-red-900/30 text-red-600 mb-6 shadow-lg">
          <UserX size={32} />
        </div>
        <h1 className="text-2xl font-serif font-bold text-red-900 dark:text-red-400 mb-2">
          Accès refusé
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-300 mb-6">
          L'adresse <strong>{email}</strong> n'est pas autorisée à accéder à l'espace admin.<br />
          Contacte le président si tu penses que c'est une erreur.
        </p>
        <div className="flex gap-3 justify-center">
          <button
            onClick={async () => {
              await supabase.auth.signOut();
              navigate('home');
            }}
            className="px-6 py-3 bg-stone-100 dark:bg-stone-700 text-stone-700 dark:text-stone-200 rounded-lg font-semibold hover:bg-stone-200 transition-all press"
          >
            Se déconnecter
          </button>
          <button
            onClick={() => navigate('home')}
            className="px-6 py-3 bg-emerald-900 text-white rounded-lg font-semibold hover:bg-emerald-800 transition-all press"
          >
            Retour à l'accueil
          </button>
        </div>
      </div>
    </FullScreen>
  );
}

/* ===========================================================
 * Main dashboard
 * =========================================================== */
function Dashboard({ session, navigate }) {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('pending'); // start on "à traiter"
  const [search, setSearch] = useState('');

  const loadApps = async () => {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from('membership_applications')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      console.error(error);
      setError(error.message);
    } else {
      setApps(data || []);
    }
    setLoading(false);
  };

  useEffect(() => { loadApps(); }, []);

  const counts = useMemo(() => {
    const c = { all: apps.length, pending: 0, contacted: 0, accepted: 0, rejected: 0, archived: 0 };
    apps.forEach((a) => { if (c[a.status] != null) c[a.status]++; });
    return c;
  }, [apps]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return apps.filter((a) => {
      if (filter !== 'all' && a.status !== filter) return false;
      if (!q) return true;
      return (
        `${a.first_name} ${a.last_name}`.toLowerCase().includes(q) ||
        (a.email || '').toLowerCase().includes(q) ||
        (a.institution || '').toLowerCase().includes(q)
      );
    });
  }, [apps, filter, search]);

  const updateApp = async (id, changes) => {
    // Optimistic update
    setApps((prev) => prev.map((a) => (a.id === id ? { ...a, ...changes } : a)));
    const { error } = await supabase
      .from('membership_applications')
      .update(changes)
      .eq('id', id);
    if (error) {
      console.error(error);
      alert('Erreur lors de la mise à jour : ' + error.message);
      loadApps(); // rollback by refetching
    }
  };

  const deleteApp = async (id, label) => {
    const confirmed = window.confirm(
      `Supprimer définitivement la candidature de ${label} ?\n\n` +
      `Cette action est IRRÉVERSIBLE — la ligne sera effacée de la base.\n` +
      `Pour un rangement non destructif, utilise plutôt "Archiver".`
    );
    if (!confirmed) return;
    // Optimistic remove
    const prev = apps;
    setApps((p) => p.filter((a) => a.id !== id));
    const { error } = await supabase
      .from('membership_applications')
      .delete()
      .eq('id', id);
    if (error) {
      console.error(error);
      alert(
        'Erreur lors de la suppression : ' + error.message +
        '\n\nVérifie que la migration 003_admin_delete.sql a bien été exécutée dans Supabase.'
      );
      setApps(prev); // rollback
    }
  };

  const exportCsv = () => {
    const headers = [
      'Date', 'Prénom', 'Nom', 'Email', 'Téléphone', 'Établissement',
      'Niveau', 'Filière', 'Ville', 'Année d\'arrivée', 'Motivation',
      'Source', 'Newsletter', 'Statut', 'Notes',
    ];
    const rows = filtered.map((a) => [
      new Date(a.created_at).toLocaleString('fr-FR'),
      a.first_name, a.last_name, a.email, a.phone || '',
      a.institution || '', LEVEL_LABELS[a.study_level] || a.study_level || '',
      a.field_of_study || '', a.city || '', a.arrival_year || '',
      a.motivation || '', REFERRAL_LABELS[a.referral_source] || a.referral_source || '',
      a.consent_newsletter ? 'Oui' : 'Non',
      STATUS[a.status]?.label || a.status, a.notes || '',
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aem-candidatures-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-900">
      {/* Top bar */}
      <header className="sticky top-0 z-20 bg-white dark:bg-stone-800 border-b border-stone-200 dark:border-stone-700 shadow-sm">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-900 text-yellow-400 flex items-center justify-center shadow">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h1 className="font-serif font-bold text-lg text-emerald-900 dark:text-yellow-400 leading-tight">
                Admin AEM
              </h1>
              <p className="text-xs text-stone-500 dark:text-stone-400 hidden sm:block">
                {session.user.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={exportCsv}
              title="Exporter en CSV"
              className="hidden sm:inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-stone-100 dark:bg-stone-700 text-stone-700 dark:text-stone-200 text-sm font-semibold hover:bg-stone-200 transition-all press"
            >
              <Download size={16} />
              CSV
            </button>
            <button
              onClick={() => navigate('home')}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-stone-100 dark:bg-stone-700 text-stone-700 dark:text-stone-200 text-sm font-semibold hover:bg-stone-200 transition-all press"
            >
              <ArrowLeft size={16} />
              <span className="hidden sm:inline">Site</span>
            </button>
            <button
              onClick={async () => { await supabase.auth.signOut(); navigate('home'); }}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 text-sm font-semibold hover:bg-red-200 dark:hover:bg-red-900/50 transition-all press"
            >
              <LogOut size={16} />
              <span className="hidden sm:inline">Déconnexion</span>
            </button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6 md:py-8">
        {/* Filter tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          <FilterTab label="Tous"      count={counts.all}       active={filter === 'all'}       onClick={() => setFilter('all')} />
          <FilterTab label="À traiter" count={counts.pending}   active={filter === 'pending'}   onClick={() => setFilter('pending')}   dot="bg-yellow-500" />
          <FilterTab label="Contactés" count={counts.contacted} active={filter === 'contacted'} onClick={() => setFilter('contacted')} dot="bg-blue-500" />
          <FilterTab label="Acceptés"  count={counts.accepted}  active={filter === 'accepted'}  onClick={() => setFilter('accepted')}  dot="bg-emerald-500" />
          <FilterTab label="Refusés"   count={counts.rejected}  active={filter === 'rejected'}  onClick={() => setFilter('rejected')}  dot="bg-red-500" />
          <FilterTab label="Archivés"  count={counts.archived}  active={filter === 'archived'}  onClick={() => setFilter('archived')}  dot="bg-stone-400" />
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            placeholder="Rechercher par nom, email, établissement…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-3 rounded-lg border border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-800 text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-stone-500">
            <Loader2 size={32} className="animate-spin mb-3" />
            Chargement des candidatures…
          </div>
        ) : error ? (
          <div className="p-6 rounded-xl bg-red-50 border border-red-200 text-red-700 flex gap-3 items-start">
            <AlertCircle className="flex-shrink-0" />
            <div>
              <p className="font-bold">Impossible de charger les candidatures</p>
              <p className="text-sm mt-1">{error}</p>
              <p className="text-xs mt-2 text-red-600">
                Vérifie que la migration SQL admin (002_admin_rls.sql) a bien été exécutée dans Supabase.
              </p>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState filter={filter} total={counts.all} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-6">
            {filtered.map((app) => (
              <ApplicationCard key={app.id} app={app} onUpdate={updateApp} onDelete={deleteApp} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ===========================================================
 * Card for a single application
 * =========================================================== */
function ApplicationCard({ app, onUpdate, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  const [notes, setNotes] = useState(app.notes || '');
  const [notesDirty, setNotesDirty] = useState(false);
  const [savingNotes, setSavingNotes] = useState(false);

  const status = STATUS[app.status] || STATUS.pending;
  const date = new Date(app.created_at).toLocaleDateString('fr-FR', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

  const saveNotes = async () => {
    setSavingNotes(true);
    await onUpdate(app.id, { notes: notes || null });
    setSavingNotes(false);
    setNotesDirty(false);
  };

  return (
    <div className={`bg-white dark:bg-stone-800 rounded-xl border shadow-sm overflow-hidden transition-all hover:shadow-md ${status.color.includes('border-') ? status.color.replace(/bg-\S+|text-\S+/g, '').trim() : 'border-stone-200 dark:border-stone-700'}`}>
      {/* Header */}
      <div className="p-4 md:p-5 border-b border-stone-100 dark:border-stone-700">
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-stone-800 dark:text-stone-100 text-lg leading-tight truncate">
              {app.first_name} {app.last_name}
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">{date}</p>
          </div>
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border flex-shrink-0 ${status.color}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`}></span>
            {status.label}
          </span>
        </div>

        <div className="space-y-1.5 text-sm">
          <a href={`mailto:${app.email}`} className="flex items-center gap-2 text-stone-700 dark:text-stone-200 hover:text-emerald-900 dark:hover:text-yellow-400 transition-colors truncate">
            <Mail size={14} className="flex-shrink-0 text-stone-400" />
            <span className="truncate">{app.email}</span>
          </a>
          {app.phone && (
            <a href={`tel:${app.phone}`} className="flex items-center gap-2 text-stone-700 dark:text-stone-200 hover:text-emerald-900 dark:hover:text-yellow-400 transition-colors">
              <Phone size={14} className="flex-shrink-0 text-stone-400" />
              {app.phone}
            </a>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="p-4 md:p-5 space-y-3 text-sm">
        <InfoRow icon={GraduationCap} label="Parcours">
          <div>{app.institution}</div>
          <div className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
            {LEVEL_LABELS[app.study_level] || app.study_level}
            {app.field_of_study && <> · {app.field_of_study}</>}
          </div>
        </InfoRow>

        {(app.city || app.arrival_year) && (
          <InfoRow icon={MapPin} label="Résidence">
            {[app.city, app.arrival_year && `arrivé(e) en ${app.arrival_year}`].filter(Boolean).join(' · ')}
          </InfoRow>
        )}

        {app.referral_source && (
          <InfoRow icon={Calendar} label="Source">
            {REFERRAL_LABELS[app.referral_source] || app.referral_source}
          </InfoRow>
        )}

        {/* Motivation collapsible */}
        <div className="pt-2 border-t border-stone-100 dark:border-stone-700">
          <p className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1.5">
            Motivation
          </p>
          <p className={`text-stone-700 dark:text-stone-200 leading-relaxed whitespace-pre-wrap ${expanded ? '' : 'line-clamp-3'}`}>
            {app.motivation}
          </p>
          {app.motivation && app.motivation.length > 150 && (
            <button
              onClick={() => setExpanded(!expanded)}
              className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-yellow-400 hover:underline"
            >
              {expanded ? 'Réduire' : 'Voir plus'}
              {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>
          )}
        </div>

        {/* Notes */}
        <div className="pt-2 border-t border-stone-100 dark:border-stone-700">
          <label className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1.5 block">
            Notes internes
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => { setNotes(e.target.value); setNotesDirty(true); }}
            placeholder="Ajoute des notes pour l'équipe…"
            className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-stone-600 bg-stone-50 dark:bg-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 resize-none"
          />
          {notesDirty && (
            <button
              onClick={saveNotes}
              disabled={savingNotes}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 disabled:opacity-50"
            >
              {savingNotes ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
              Enregistrer
            </button>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="p-3 md:p-4 bg-stone-50 dark:bg-stone-900/50 border-t border-stone-100 dark:border-stone-700 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          {app.status === 'pending' && (
            <ActionBtn onClick={() => onUpdate(app.id, { status: 'contacted' })} color="blue" icon={Mail}>
              Marquer contacté
            </ActionBtn>
          )}
          {app.status === 'contacted' && (
            <ActionBtn onClick={() => onUpdate(app.id, { status: 'pending' })} color="stone" icon={ArrowLeft}>
              Re-en attente
            </ActionBtn>
          )}
          <ActionBtn onClick={() => onUpdate(app.id, { status: 'accepted' })} color="emerald" icon={CheckCircle2} disabled={app.status === 'accepted'}>
            Accepter
          </ActionBtn>
          <ActionBtn onClick={() => onUpdate(app.id, { status: 'rejected' })} color="red" icon={XCircle} disabled={app.status === 'rejected'}>
            Refuser
          </ActionBtn>
          <ActionBtn onClick={() => onUpdate(app.id, { status: 'archived' })} color="stone" icon={Archive} disabled={app.status === 'archived'}>
            Archiver
          </ActionBtn>
        </div>
        {/* Destructive zone — separated visually from the normal flow */}
        <div className="pt-2 border-t border-stone-200 dark:border-stone-700">
          <button
            onClick={() => onDelete(app.id, `${app.first_name} ${app.last_name}`)}
            title="Supprimer définitivement (spam / troll)"
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-red-700 dark:text-red-400 bg-transparent hover:bg-red-50 dark:hover:bg-red-900/20 border border-dashed border-red-300 dark:border-red-800 transition-all press"
          >
            <Trash2 size={14} />
            Supprimer définitivement
          </button>
        </div>
      </div>
    </div>
  );
}

/* ===========================================================
 * Small UI helpers
 * =========================================================== */
function FullScreen({ children }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-100 dark:bg-stone-900 p-4">
      {children}
    </div>
  );
}

function FilterTab({ label, count, active, onClick, dot }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all press ${
        active
          ? 'bg-emerald-900 text-white shadow-lg'
          : 'bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-200 border border-stone-200 dark:border-stone-700 hover:border-emerald-300'
      }`}
    >
      {dot && <span className={`w-2 h-2 rounded-full ${dot}`}></span>}
      {label}
      <span className={`px-1.5 py-0.5 rounded-md text-xs font-bold ${active ? 'bg-emerald-800 text-yellow-200' : 'bg-stone-100 dark:bg-stone-700 text-stone-600 dark:text-stone-300'}`}>
        {count}
      </span>
    </button>
  );
}

function InfoRow({ icon: Icon, label, children }) {
  return (
    <div className="flex gap-2">
      <Icon size={14} className="flex-shrink-0 mt-1 text-stone-400" />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
          {label}
        </p>
        <div className="text-stone-700 dark:text-stone-200">{children}</div>
      </div>
    </div>
  );
}

function ActionBtn({ onClick, color, icon: Icon, disabled, children }) {
  const colors = {
    emerald: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    red: 'bg-red-600 hover:bg-red-700 text-white',
    blue: 'bg-blue-600 hover:bg-blue-700 text-white',
    stone: 'bg-stone-200 hover:bg-stone-300 text-stone-700 dark:bg-stone-700 dark:hover:bg-stone-600 dark:text-stone-200',
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed press ${colors[color]}`}
    >
      <Icon size={14} />
      <span>{children}</span>
    </button>
  );
}

function EmptyState({ filter, total }) {
  const messages = {
    all: total === 0
      ? { t: 'Aucune candidature pour le moment', s: 'Les nouvelles candidatures apparaîtront ici.' }
      : null,
    pending: { t: 'Rien à traiter 🎉', s: 'Toutes les candidatures ont été traitées. Bon boulot !' },
    contacted: { t: 'Aucun candidat en cours', s: 'Personne n\'est actuellement en attente de réponse.' },
    accepted: { t: 'Aucun candidat accepté', s: 'Les candidats acceptés apparaîtront ici.' },
    rejected: { t: 'Aucun candidat refusé', s: 'Les candidats refusés apparaîtront ici.' },
    archived: { t: 'Aucune candidature archivée', s: 'Les candidatures archivées apparaîtront ici.' },
  };
  const msg = messages[filter] || messages.all;
  if (!msg) return null;
  return (
    <div className="text-center py-16 text-stone-500 dark:text-stone-400">
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-stone-100 dark:bg-stone-800 mb-4">
        <Mail size={24} />
      </div>
      <p className="font-bold text-lg text-stone-700 dark:text-stone-200">{msg.t}</p>
      <p className="text-sm mt-1">{msg.s}</p>
    </div>
  );
}
