import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  LayoutDashboard,
  Users,
  Newspaper,
  Bell,
  X,
  Filter,
  Printer,
  History,
  CheckSquare,
  Square,
  Clock,
  TrendingUp,
  PieChart,
  BarChart3,
  Sparkles,
  Inbox,
  ExternalLink,
  RefreshCw,
  Send,
  FileText,
} from 'lucide-react';
import { supabase, ADMIN_EMAILS, isAdminEmail } from '../src/lib/supabase';
import EventsView from '../components/admin/EventsView';
import CampaignsView from '../components/admin/CampaignsView';
import InvoicesView from '../components/admin/InvoicesView';

/* ===========================================================
 * Static UI copy (admin-only — single user, hardcoded FR)
 * =========================================================== */
const STATUS = {
  pending:   { label: 'À traiter',   color: 'bg-yellow-100 text-yellow-900 border-yellow-300',  dot: 'bg-yellow-500',  ring: 'ring-yellow-300' },
  contacted: { label: 'Contacté',    color: 'bg-blue-100 text-blue-900 border-blue-300',        dot: 'bg-blue-500',    ring: 'ring-blue-300' },
  accepted:  { label: 'Accepté',     color: 'bg-emerald-100 text-emerald-900 border-emerald-300', dot: 'bg-emerald-500', ring: 'ring-emerald-300' },
  rejected:  { label: 'Refusé',      color: 'bg-red-100 text-red-900 border-red-300',           dot: 'bg-red-500',     ring: 'ring-red-300' },
  archived:  { label: 'Archivé',     color: 'bg-stone-100 text-stone-700 border-stone-300',     dot: 'bg-stone-400',   ring: 'ring-stone-300' },
};

const LEVEL_LABELS = {
  l1: 'Licence 1', l2: 'Licence 2', l3: 'Licence 3',
  m1: 'Master 1', m2: 'Master 2', phd: 'Doctorat', other: 'Autre',
};
const REFERRAL_LABELS = {
  instagram: 'Instagram', word: 'Bouche à oreille', friend: 'Ami(e)',
  university: 'Université', search: 'Google', other: 'Autre',
};
const SOURCE_LABELS = {
  footer: 'Pied de page', event: 'Événement', popup: 'Pop-up', join: 'Formulaire',
};

// Couleurs par catégorie pour les graphiques
const CHART_COLORS = {
  pending: '#eab308',
  contacted: '#3b82f6',
  accepted: '#10b981',
  rejected: '#ef4444',
  archived: '#a8a29e',
  l1: '#fbbf24', l2: '#f59e0b', l3: '#d97706',
  m1: '#10b981', m2: '#059669', phd: '#7c3aed', other: '#94a3b8',
  instagram: '#e1306c', word: '#fbbf24', friend: '#10b981',
  university: '#3b82f6', search: '#8b5cf6',
};

/* ===========================================================
 * Notes : helpers pour le format JSON horodaté
 * -----------------------------------------------------------
 * La colonne `notes` (text) stocke désormais un tableau JSON
 * d'entrées { text, ts, author }. Les anciennes notes en
 * texte brut sont parsées en fallback (1 entrée legacy).
 * =========================================================== */
function parseNotes(raw) {
  if (!raw) return [];
  if (typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.every((e) => e && typeof e === 'object' && typeof e.text === 'string')) {
      return parsed;
    }
  } catch {
    // pas du JSON → legacy
  }
  return [{ text: raw, ts: null, author: 'legacy' }];
}

function appendNote(existing, text, author) {
  const list = parseNotes(existing);
  list.push({ text: text.trim(), ts: new Date().toISOString(), author: author || 'admin' });
  return JSON.stringify(list);
}

function notesPreview(raw) {
  const list = parseNotes(raw);
  if (list.length === 0) return '';
  // Dernière note ajoutée
  return list[list.length - 1].text;
}

function notesCount(raw) {
  return parseNotes(raw).length;
}

/* ===========================================================
 * Date helpers
 * =========================================================== */
const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('fr-FR', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

const formatDateShort = (iso) =>
  new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });

const startOfWeek = (d) => {
  const x = new Date(d);
  const day = x.getDay();
  const diff = (day === 0 ? -6 : 1 - day);  // semaine commence lundi
  x.setDate(x.getDate() + diff);
  x.setHours(0, 0, 0, 0);
  return x;
};

const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
};

/* ===========================================================
 * Print stylesheet (injecté une seule fois par instance)
 * =========================================================== */
const PRINT_CSS = `
@media print {
  @page { margin: 1.5cm; size: A4; }
  body * { visibility: hidden !important; }
  .admin-print-area, .admin-print-area * { visibility: visible !important; }
  .admin-print-area {
    position: absolute !important;
    left: 0 !important; top: 0 !important;
    width: 100% !important;
    background: white !important;
    color: #1c1917 !important;
    padding: 0 !important;
  }
  .admin-print-hide { display: none !important; }
}
`;

/* ===========================================================
 * Default export — auth wrapper
 * =========================================================== */
export default function Admin({ navigate }) {
  const [session, setSession] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setChecking(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, sess) => {
      setSession(sess);
      setChecking(false);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // Inject print stylesheet une fois
  useEffect(() => {
    const id = 'admin-print-css';
    if (document.getElementById(id)) return;
    const style = document.createElement('style');
    style.id = id;
    style.textContent = PRINT_CSS;
    document.head.appendChild(style);
    return () => { document.getElementById(id)?.remove(); };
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
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus('sending');
    setError('');
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: window.location.origin + '/admin' },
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
 * Unauthorized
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
            onClick={async () => { await supabase.auth.signOut(); navigate('home'); }}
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
 * Dashboard — orchestrator (3 vues : stats, candidatures, newsletter)
 * =========================================================== */
function Dashboard({ session, navigate }) {
  const [view, setView] = useState(() => localStorage.getItem('admin_view') || 'stats');
  const [apps, setApps] = useState([]);
  const [subs, setSubs] = useState([]);
  const [loadingApps, setLoadingApps] = useState(true);
  const [loadingSubs, setLoadingSubs] = useState(true);
  const [error, setError] = useState(null);

  // Notifications temps réel
  const [newApps, setNewApps] = useState([]);  // candidats arrivés depuis lastSeen
  const [newSubs, setNewSubs] = useState([]);
  const [bellOpen, setBellOpen] = useState(false);

  // Toasts éphémères
  const [toasts, setToasts] = useState([]);

  const lastSeenRef = useRef(localStorage.getItem('admin_last_seen') || new Date().toISOString());

  const adminEmail = session.user.email;

  // Persiste la vue active
  useEffect(() => {
    localStorage.setItem('admin_view', view);
  }, [view]);

  /* ----- Loaders ----- */
  const loadApps = async () => {
    setLoadingApps(true);
    setError(null);
    const { data, error } = await supabase
      .from('membership_applications')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) setError(error.message);
    else setApps(data || []);
    setLoadingApps(false);
  };

  const loadSubs = async () => {
    setLoadingSubs(true);
    const { data, error } = await supabase
      .from('newsletter_subscribers')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error) setSubs(data || []);
    setLoadingSubs(false);
  };

  useEffect(() => {
    loadApps();
    loadSubs();
  }, []);

  /* ----- Realtime subscriptions ----- */
  useEffect(() => {
    const channel = supabase
      .channel('admin-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'membership_applications' },
        (payload) => {
          const row = payload.new;
          setApps((prev) => [row, ...prev.filter((a) => a.id !== row.id)]);
          setNewApps((prev) => [{ id: row.id, label: `${row.first_name || ''} ${row.last_name || ''}`.trim() || row.email, ts: row.created_at }, ...prev].slice(0, 20));
          pushToast({ kind: 'app', text: `Nouvelle candidature : ${row.first_name} ${row.last_name}`, onClick: () => { setView('applications'); } });
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'membership_applications' },
        (payload) => {
          const row = payload.new;
          setApps((prev) => prev.map((a) => (a.id === row.id ? row : a)));
        },
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'membership_applications' },
        (payload) => {
          const id = payload.old?.id;
          if (id) setApps((prev) => prev.filter((a) => a.id !== id));
        },
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'newsletter_subscribers' },
        (payload) => {
          const row = payload.new;
          setSubs((prev) => [row, ...prev.filter((s) => s.id !== row.id)]);
          setNewSubs((prev) => [{ id: row.id, label: row.email, ts: row.created_at }, ...prev].slice(0, 20));
          pushToast({ kind: 'sub', text: `Nouvel abonné : ${row.email}`, onClick: () => { setView('newsletter'); } });
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'newsletter_subscribers' },
        (payload) => {
          const row = payload.new;
          setSubs((prev) => prev.map((s) => (s.id === row.id ? row : s)));
        },
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'newsletter_subscribers' },
        (payload) => {
          const id = payload.old?.id;
          if (id) setSubs((prev) => prev.filter((s) => s.id !== id));
        },
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ----- Toast helpers ----- */
  const pushToast = (toast) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { id, ...toast }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 5000);
  };

  const dismissToast = (id) => setToasts((prev) => prev.filter((t) => t.id !== id));

  /* ----- Mark notifications as seen ----- */
  const markAllSeen = () => {
    const now = new Date().toISOString();
    localStorage.setItem('admin_last_seen', now);
    lastSeenRef.current = now;
    setNewApps([]);
    setNewSubs([]);
  };

  const newCount = newApps.length + newSubs.length;

  /* ----- Mutations partagées ----- */
  const updateApp = async (id, changes) => {
    setApps((prev) => prev.map((a) => (a.id === id ? { ...a, ...changes } : a)));
    const { error } = await supabase
      .from('membership_applications')
      .update(changes)
      .eq('id', id);
    if (error) {
      pushToast({ kind: 'error', text: 'Erreur mise à jour : ' + error.message });
      loadApps();
    }
  };

  const bulkUpdateApps = async (ids, changes) => {
    if (ids.length === 0) return;
    setApps((prev) => prev.map((a) => (ids.includes(a.id) ? { ...a, ...changes } : a)));
    const { error } = await supabase
      .from('membership_applications')
      .update(changes)
      .in('id', ids);
    if (error) {
      pushToast({ kind: 'error', text: 'Erreur action groupée : ' + error.message });
      loadApps();
    } else {
      pushToast({ kind: 'success', text: `${ids.length} candidature(s) mises à jour` });
    }
  };

  const deleteApp = async (id, label) => {
    const ok = window.confirm(
      `Supprimer définitivement la candidature de ${label} ?\n\nCette action est IRRÉVERSIBLE.\nPour un rangement non destructif, utilise "Archiver".`
    );
    if (!ok) return;
    const prev = apps;
    setApps((p) => p.filter((a) => a.id !== id));
    const { error } = await supabase.from('membership_applications').delete().eq('id', id);
    if (error) {
      pushToast({ kind: 'error', text: 'Erreur suppression : ' + error.message });
      setApps(prev);
    } else {
      pushToast({ kind: 'success', text: 'Candidature supprimée' });
    }
  };

  const bulkDeleteApps = async (ids) => {
    if (ids.length === 0) return;
    const ok = window.confirm(`Supprimer définitivement ${ids.length} candidature(s) ?\n\nCette action est IRRÉVERSIBLE.`);
    if (!ok) return;
    const prev = apps;
    setApps((p) => p.filter((a) => !ids.includes(a.id)));
    const { error } = await supabase.from('membership_applications').delete().in('id', ids);
    if (error) {
      pushToast({ kind: 'error', text: 'Erreur suppression : ' + error.message });
      setApps(prev);
    } else {
      pushToast({ kind: 'success', text: `${ids.length} supprimée(s)` });
    }
  };

  const deleteSub = async (id, email) => {
    const ok = window.confirm(`Supprimer l'abonné ${email} ?\n(Conformité RGPD : suppression définitive.)`);
    if (!ok) return;
    const prev = subs;
    setSubs((p) => p.filter((s) => s.id !== id));
    const { error } = await supabase.from('newsletter_subscribers').delete().eq('id', id);
    if (error) {
      pushToast({ kind: 'error', text: 'Erreur : ' + error.message });
      setSubs(prev);
    } else {
      pushToast({ kind: 'success', text: 'Abonné supprimé' });
    }
  };

  const bulkDeleteSubs = async (ids) => {
    if (ids.length === 0) return;
    const ok = window.confirm(`Supprimer ${ids.length} abonné(s) ?\n(Conformité RGPD : suppression définitive.)`);
    if (!ok) return;
    const prev = subs;
    setSubs((p) => p.filter((s) => !ids.includes(s.id)));
    const { error } = await supabase.from('newsletter_subscribers').delete().in('id', ids);
    if (error) {
      pushToast({ kind: 'error', text: 'Erreur : ' + error.message });
      setSubs(prev);
    } else {
      pushToast({ kind: 'success', text: `${ids.length} abonné(s) supprimé(s)` });
    }
  };

  /* ----- Render ----- */
  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-900">
      {/* ======= Top bar ======= */}
      <header className="sticky top-0 z-30 bg-white dark:bg-stone-800 border-b border-stone-200 dark:border-stone-700 shadow-sm admin-print-hide">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            {/* Logo + tabs */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-emerald-900 text-yellow-400 flex items-center justify-center shadow flex-shrink-0">
                <ShieldCheck size={20} />
              </div>
              <div className="min-w-0">
                <h1 className="font-serif font-bold text-lg text-emerald-900 dark:text-yellow-400 leading-tight">
                  Admin AEM
                </h1>
                <p className="text-xs text-stone-500 dark:text-stone-400 hidden sm:block truncate">{adminEmail}</p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2">
              <NotificationBell
                count={newCount}
                open={bellOpen}
                onToggle={() => setBellOpen((o) => !o)}
                onClose={() => setBellOpen(false)}
                newApps={newApps}
                newSubs={newSubs}
                onClear={markAllSeen}
                onJump={(target) => { setView(target); setBellOpen(false); }}
              />
              <button
                onClick={() => { loadApps(); loadSubs(); pushToast({ kind: 'info', text: 'Données rafraîchies' }); }}
                title="Rafraîchir"
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-stone-100 dark:bg-stone-700 text-stone-700 dark:text-stone-200 text-sm font-semibold hover:bg-stone-200 transition-all press"
              >
                <RefreshCw size={16} />
              </button>
              <button
                onClick={() => navigate('home')}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-stone-100 dark:bg-stone-700 text-stone-700 dark:text-stone-200 text-sm font-semibold hover:bg-stone-200 transition-all press"
              >
                <ArrowLeft size={16} />
                <span className="hidden md:inline">Site</span>
              </button>
              <button
                onClick={async () => { await supabase.auth.signOut(); navigate('home'); }}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 text-sm font-semibold hover:bg-red-200 dark:hover:bg-red-900/50 transition-all press"
              >
                <LogOut size={16} />
                <span className="hidden md:inline">Quitter</span>
              </button>
            </div>
          </div>

          {/* Tabs principales */}
          <nav className="flex gap-1 mt-3 -mb-px overflow-x-auto scrollbar-hide">
            <ViewTab
              active={view === 'stats'}
              onClick={() => setView('stats')}
              icon={LayoutDashboard}
              label="Tableau de bord"
            />
            <ViewTab
              active={view === 'applications'}
              onClick={() => setView('applications')}
              icon={Users}
              label="Candidatures"
              badge={apps.filter((a) => a.status === 'pending').length}
            />
            <ViewTab
              active={view === 'newsletter'}
              onClick={() => setView('newsletter')}
              icon={Newspaper}
              label="Newsletter"
              badge={subs.filter((s) => !s.confirmed).length}
              badgeColor="bg-yellow-500"
            />
            <ViewTab
              active={view === 'events'}
              onClick={() => setView('events')}
              icon={Calendar}
              label="Événements"
            />
            <ViewTab
              active={view === 'campaigns'}
              onClick={() => setView('campaigns')}
              icon={Send}
              label="Campagnes"
            />
            <ViewTab
              active={view === 'invoices'}
              onClick={() => setView('invoices')}
              icon={FileText}
              label="Factures"
            />
          </nav>
        </div>
      </header>

      {/* ======= Content ======= */}
      <div className="container mx-auto px-4 py-6 md:py-8">
        {view === 'stats' && (
          <StatsView apps={apps} subs={subs} loading={loadingApps || loadingSubs} onJump={setView} />
        )}
        {view === 'applications' && (
          <ApplicationsView
            apps={apps}
            loading={loadingApps}
            error={error}
            onUpdate={updateApp}
            onBulkUpdate={bulkUpdateApps}
            onDelete={deleteApp}
            onBulkDelete={bulkDeleteApps}
            adminEmail={adminEmail}
          />
        )}
        {view === 'newsletter' && (
          <NewsletterView
            subs={subs}
            loading={loadingSubs}
            onDelete={deleteSub}
            onBulkDelete={bulkDeleteSubs}
          />
        )}
        {view === 'events' && (
          <EventsView adminEmail={adminEmail} pushToast={pushToast} />
        )}
        {view === 'campaigns' && (
          <CampaignsView adminEmail={adminEmail} pushToast={pushToast} />
        )}
        {view === 'invoices' && (
          <InvoicesView adminEmail={adminEmail} pushToast={pushToast} />
        )}
      </div>

      {/* ======= Toasts ======= */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

/* ===========================================================
 * StatsView — KPIs & graphiques
 * =========================================================== */
function StatsView({ apps, subs, loading, onJump }) {
  const stats = useMemo(() => computeStats(apps, subs), [apps, subs]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-stone-500">
        <Loader2 size={32} className="animate-spin mb-3" />
        Chargement des statistiques…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Hero KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <KpiCard
          icon={Users}
          label="Candidatures"
          value={stats.totalApps}
          sub={`${stats.appsThisWeek} cette semaine`}
          color="emerald"
          onClick={() => onJump('applications')}
        />
        <KpiCard
          icon={Inbox}
          label="À traiter"
          value={stats.byStatus.pending || 0}
          sub={stats.byStatus.pending > 0 ? 'Urgent' : 'Tout est à jour 🎉'}
          color="yellow"
          onClick={() => onJump('applications')}
        />
        <KpiCard
          icon={CheckCircle2}
          label="Taux d'acceptation"
          value={stats.acceptanceRate != null ? `${stats.acceptanceRate}%` : '—'}
          sub={`${stats.byStatus.accepted || 0} acceptés / ${(stats.byStatus.accepted || 0) + (stats.byStatus.rejected || 0)} traités`}
          color="blue"
        />
        <KpiCard
          icon={Newspaper}
          label="Abonnés newsletter"
          value={stats.subsConfirmed}
          sub={`+ ${stats.subsPending} en attente`}
          color="purple"
          onClick={() => onJump('newsletter')}
        />
      </div>

      {/* Graphiques */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        <ChartCard icon={BarChart3} title="Candidatures par semaine" sub="8 dernières semaines">
          <TimeBars data={stats.appsByWeek} />
        </ChartCard>

        <ChartCard icon={PieChart} title="Répartition par statut">
          <DistList data={stats.statusDist} labelMap={(k) => STATUS[k]?.label || k} colorMap={(k) => CHART_COLORS[k] || '#94a3b8'} />
        </ChartCard>

        <ChartCard icon={TrendingUp} title="Sources de découverte" sub="comment ils nous trouvent">
          <DistList data={stats.sourceDist} labelMap={(k) => REFERRAL_LABELS[k] || k} colorMap={(k) => CHART_COLORS[k] || '#94a3b8'} />
        </ChartCard>

        <ChartCard icon={GraduationCap} title="Niveaux d'études">
          <DistList data={stats.levelDist} labelMap={(k) => LEVEL_LABELS[k] || k} colorMap={(k) => CHART_COLORS[k] || '#94a3b8'} />
        </ChartCard>
      </div>

      {/* Top villes */}
      {stats.topCities.length > 0 && (
        <ChartCard icon={MapPin} title="Top villes" sub="d'où viennent nos candidats">
          <div className="flex flex-wrap gap-2">
            {stats.topCities.map(([city, n]) => (
              <span key={city} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-stone-100 dark:bg-stone-700 text-sm">
                <span className="font-semibold text-stone-700 dark:text-stone-200">{city}</span>
                <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-emerald-900 text-yellow-200">{n}</span>
              </span>
            ))}
          </div>
        </ChartCard>
      )}

      {/* Récap textuel */}
      <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-xl p-4 md:p-5 flex gap-3">
        <Sparkles className="text-emerald-700 dark:text-yellow-400 flex-shrink-0" size={20} />
        <div className="text-sm text-stone-700 dark:text-stone-200">
          <p className="font-bold mb-1">Récap</p>
          <p>
            Tu as <strong>{stats.totalApps}</strong> candidature{stats.totalApps > 1 ? 's' : ''} en base
            {stats.appsThisWeek > 0 && <> dont <strong>{stats.appsThisWeek}</strong> cette semaine</>}.
            {' '}{stats.byStatus.pending > 0
              ? <>Il reste <strong>{stats.byStatus.pending}</strong> à traiter en priorité.</>
              : <>Aucune candidature en attente, beau boulot ✨</>
            }
            {' '}Newsletter : <strong>{stats.subsConfirmed}</strong> abonné{stats.subsConfirmed > 1 ? 's' : ''} confirmé{stats.subsConfirmed > 1 ? 's' : ''}
            {stats.subsPending > 0 && <>, <strong>{stats.subsPending}</strong> en attente de confirmation</>}.
          </p>
        </div>
      </div>
    </div>
  );
}

function computeStats(apps, subs) {
  const byStatus = {};
  const sourceDist = {};
  const levelDist = {};
  const cityCount = {};
  const weekStart = startOfWeek(new Date());
  let appsThisWeek = 0;

  for (const a of apps) {
    byStatus[a.status] = (byStatus[a.status] || 0) + 1;
    if (a.referral_source) sourceDist[a.referral_source] = (sourceDist[a.referral_source] || 0) + 1;
    if (a.study_level) levelDist[a.study_level] = (levelDist[a.study_level] || 0) + 1;
    if (a.city) cityCount[a.city.trim()] = (cityCount[a.city.trim()] || 0) + 1;
    if (new Date(a.created_at) >= weekStart) appsThisWeek++;
  }

  // 8 dernières semaines
  const weeks = [];
  for (let i = 7; i >= 0; i--) {
    const start = startOfWeek(daysAgo(i * 7));
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    const count = apps.filter((a) => {
      const d = new Date(a.created_at);
      return d >= start && d < end;
    }).length;
    weeks.push({
      label: `${start.getDate().toString().padStart(2, '0')}/${(start.getMonth() + 1).toString().padStart(2, '0')}`,
      value: count,
    });
  }

  const accepted = byStatus.accepted || 0;
  const rejected = byStatus.rejected || 0;
  const treated = accepted + rejected;
  const acceptanceRate = treated > 0 ? Math.round((accepted / treated) * 100) : null;

  const subsConfirmed = subs.filter((s) => s.confirmed).length;
  const subsPending = subs.length - subsConfirmed;

  // Distribution helper : array de [key, count] triés desc
  const toDist = (obj) => Object.entries(obj).sort((a, b) => b[1] - a[1]);

  return {
    totalApps: apps.length,
    appsThisWeek,
    byStatus,
    statusDist: toDist(byStatus),
    sourceDist: toDist(sourceDist),
    levelDist: toDist(levelDist),
    appsByWeek: weeks,
    acceptanceRate,
    subsConfirmed,
    subsPending,
    topCities: toDist(cityCount).slice(0, 8),
  };
}

/* ======= Stats UI bricks ======= */
function KpiCard({ icon: Icon, label, value, sub, color = 'emerald', onClick }) {
  const palette = {
    emerald: 'from-emerald-600 to-emerald-800 text-yellow-100',
    yellow:  'from-yellow-500 to-yellow-700 text-emerald-900',
    blue:    'from-blue-600 to-blue-800 text-white',
    purple:  'from-purple-600 to-purple-800 text-white',
    red:     'from-red-600 to-red-800 text-white',
  }[color] || 'from-stone-600 to-stone-800 text-white';

  const Wrap = onClick ? 'button' : 'div';
  return (
    <Wrap
      onClick={onClick}
      className={`text-left bg-gradient-to-br ${palette} rounded-2xl p-4 md:p-5 shadow-md hover:shadow-lg transition-all ${onClick ? 'press cursor-pointer' : ''}`}
    >
      <div className="flex items-center justify-between mb-2">
        <Icon size={20} className="opacity-80" />
        {onClick && <ExternalLink size={14} className="opacity-50" />}
      </div>
      <div className="text-2xl md:text-3xl font-bold leading-none">{value}</div>
      <div className="text-xs font-semibold opacity-80 mt-1">{label}</div>
      {sub && <div className="text-xs opacity-70 mt-1">{sub}</div>}
    </Wrap>
  );
}

function ChartCard({ icon: Icon, title, sub, children }) {
  return (
    <div className="bg-white dark:bg-stone-800 rounded-xl border border-stone-200 dark:border-stone-700 p-4 md:p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-4">
        <Icon size={18} className="text-emerald-700 dark:text-yellow-400" />
        <div>
          <h3 className="font-bold text-stone-800 dark:text-stone-100">{title}</h3>
          {sub && <p className="text-xs text-stone-500 dark:text-stone-400">{sub}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

function TimeBars({ data }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  if (data.every((d) => d.value === 0)) {
    return <p className="text-sm text-stone-500 italic py-8 text-center">Aucune candidature sur la période.</p>;
  }
  return (
    <div className="flex items-end gap-2 h-40">
      {data.map((d, i) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-1 min-w-0">
          <div className="text-xs font-bold text-stone-700 dark:text-stone-200">{d.value || ''}</div>
          <div
            className="w-full rounded-t-md bg-gradient-to-t from-emerald-700 to-emerald-500 transition-all min-h-[4px]"
            style={{ height: `${(d.value / max) * 100}%` }}
            title={`Semaine du ${d.label} : ${d.value}`}
          />
          <div className="text-[10px] text-stone-500 truncate w-full text-center">{d.label}</div>
        </div>
      ))}
    </div>
  );
}

function DistList({ data, labelMap, colorMap }) {
  if (data.length === 0) {
    return <p className="text-sm text-stone-500 italic py-4">Aucune donnée.</p>;
  }
  const total = data.reduce((acc, [, n]) => acc + n, 0);
  return (
    <div className="space-y-2">
      {data.map(([key, count]) => {
        const pct = total > 0 ? Math.round((count / total) * 100) : 0;
        return (
          <div key={key}>
            <div className="flex items-center justify-between text-sm mb-1">
              <span className="font-semibold text-stone-700 dark:text-stone-200 truncate">{labelMap(key)}</span>
              <span className="text-xs text-stone-500 dark:text-stone-400 flex-shrink-0 ml-2">
                <strong className="text-stone-700 dark:text-stone-200">{count}</strong> · {pct}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-stone-100 dark:bg-stone-700 overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${pct}%`, backgroundColor: colorMap(key) }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ===========================================================
 * ApplicationsView — liste avec filtres avancés + bulk + détail
 * =========================================================== */
function ApplicationsView({ apps, loading, error, onUpdate, onBulkUpdate, onDelete, onBulkDelete, adminEmail }) {
  const [filters, setFilters] = useState({
    status: 'all',
    search: '',
    levels: [],         // [] = tous
    sources: [],
    citySearch: '',
    newsletter: 'any',  // 'any' | 'yes' | 'no'
    dateFrom: '',
    dateTo: '',
  });
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [selected, setSelected] = useState(new Set());
  const [detailId, setDetailId] = useState(null);
  const [printingApp, setPrintingApp] = useState(null);

  // Détail courant
  const detailApp = useMemo(() => apps.find((a) => a.id === detailId) || null, [apps, detailId]);

  // Quand une app sélectionnée disparaît (delete), on la retire du Set
  useEffect(() => {
    setSelected((prev) => {
      const known = new Set(apps.map((a) => a.id));
      let changed = false;
      const next = new Set();
      prev.forEach((id) => {
        if (known.has(id)) next.add(id);
        else changed = true;
      });
      return changed ? next : prev;
    });
  }, [apps]);

  // Print effect
  useEffect(() => {
    if (printingApp) {
      // Laisse le DOM se rendre puis lance le print
      const t = setTimeout(() => {
        window.print();
        setPrintingApp(null);
      }, 100);
      return () => clearTimeout(t);
    }
  }, [printingApp]);

  /* ----- Counts par statut (pour les tabs) ----- */
  const counts = useMemo(() => {
    const c = { all: apps.length, pending: 0, contacted: 0, accepted: 0, rejected: 0, archived: 0 };
    apps.forEach((a) => { if (c[a.status] != null) c[a.status]++; });
    return c;
  }, [apps]);

  /* ----- Filtrage ----- */
  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const cityQ = filters.citySearch.trim().toLowerCase();
    const fromTs = filters.dateFrom ? new Date(filters.dateFrom + 'T00:00:00').getTime() : null;
    const toTs = filters.dateTo ? new Date(filters.dateTo + 'T23:59:59').getTime() : null;

    return apps.filter((a) => {
      if (filters.status !== 'all' && a.status !== filters.status) return false;
      if (q) {
        const hay = `${a.first_name} ${a.last_name} ${a.email || ''} ${a.institution || ''} ${a.field_of_study || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filters.levels.length > 0 && !filters.levels.includes(a.study_level)) return false;
      if (filters.sources.length > 0 && !filters.sources.includes(a.referral_source)) return false;
      if (cityQ && !(a.city || '').toLowerCase().includes(cityQ)) return false;
      if (filters.newsletter === 'yes' && !a.consent_newsletter) return false;
      if (filters.newsletter === 'no' && a.consent_newsletter) return false;
      const ts = new Date(a.created_at).getTime();
      if (fromTs && ts < fromTs) return false;
      if (toTs && ts > toTs) return false;
      return true;
    });
  }, [apps, filters]);

  const activeFiltersCount =
    (filters.levels.length > 0 ? 1 : 0) +
    (filters.sources.length > 0 ? 1 : 0) +
    (filters.citySearch.trim() ? 1 : 0) +
    (filters.newsletter !== 'any' ? 1 : 0) +
    (filters.dateFrom ? 1 : 0) +
    (filters.dateTo ? 1 : 0);

  const resetFilters = () => setFilters({
    status: filters.status, search: filters.search,
    levels: [], sources: [], citySearch: '', newsletter: 'any', dateFrom: '', dateTo: '',
  });

  /* ----- Sélection bulk ----- */
  const toggleSelect = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };
  const selectAllVisible = () => setSelected(new Set(filtered.map((a) => a.id)));
  const clearSelection = () => setSelected(new Set());

  /* ----- CSV export (filtered or selection) ----- */
  const exportCsv = (rows) => {
    const headers = [
      'Date', 'Prénom', 'Nom', 'Email', 'Téléphone', 'Établissement', 'Niveau',
      'Filière', 'Ville', 'Année d\'arrivée', 'Motivation', 'Source',
      'Newsletter', 'Statut', 'Notes',
    ];
    const csvRows = rows.map((a) => [
      formatDate(a.created_at), a.first_name, a.last_name, a.email, a.phone || '',
      a.institution || '', LEVEL_LABELS[a.study_level] || a.study_level || '',
      a.field_of_study || '', a.city || '', a.arrival_year || '',
      a.motivation || '', REFERRAL_LABELS[a.referral_source] || a.referral_source || '',
      a.consent_newsletter ? 'Oui' : 'Non',
      STATUS[a.status]?.label || a.status,
      // Notes : on aplatit le JSON en texte multi-lignes
      parseNotes(a.notes).map((n) => `[${n.ts ? formatDateShort(n.ts) : '?'}] ${n.text}`).join(' | '),
    ]);
    const csv = [headers, ...csvRows]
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

  /* ----- Add note (depuis le détail) ----- */
  const addNote = async (id, text) => {
    const app = apps.find((a) => a.id === id);
    if (!app) return;
    const newNotes = appendNote(app.notes, text, adminEmail);
    await onUpdate(id, { notes: newNotes });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-stone-500">
        <Loader2 size={32} className="animate-spin mb-3" />
        Chargement des candidatures…
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 rounded-xl bg-red-50 border border-red-200 text-red-700 flex gap-3 items-start">
        <AlertCircle className="flex-shrink-0" />
        <div>
          <p className="font-bold">Impossible de charger les candidatures</p>
          <p className="text-sm mt-1">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Tabs statut */}
      <div className="flex flex-wrap gap-2 mb-4">
        <FilterTab label="Tous"      count={counts.all}       active={filters.status === 'all'}       onClick={() => setFilters((f) => ({ ...f, status: 'all' }))} />
        <FilterTab label="À traiter" count={counts.pending}   active={filters.status === 'pending'}   onClick={() => setFilters((f) => ({ ...f, status: 'pending' }))}   dot="bg-yellow-500" />
        <FilterTab label="Contactés" count={counts.contacted} active={filters.status === 'contacted'} onClick={() => setFilters((f) => ({ ...f, status: 'contacted' }))} dot="bg-blue-500" />
        <FilterTab label="Acceptés"  count={counts.accepted}  active={filters.status === 'accepted'}  onClick={() => setFilters((f) => ({ ...f, status: 'accepted' }))}  dot="bg-emerald-500" />
        <FilterTab label="Refusés"   count={counts.rejected}  active={filters.status === 'rejected'}  onClick={() => setFilters((f) => ({ ...f, status: 'rejected' }))}  dot="bg-red-500" />
        <FilterTab label="Archivés"  count={counts.archived}  active={filters.status === 'archived'}  onClick={() => setFilters((f) => ({ ...f, status: 'archived' }))}  dot="bg-stone-400" />
      </div>

      {/* Search + advanced toggle + export */}
      <div className="flex flex-col md:flex-row gap-2 mb-4">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            placeholder="Rechercher par nom, email, établissement, filière…"
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
            className="w-full pl-11 pr-4 py-3 rounded-lg border border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-800 text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
        <button
          onClick={() => setShowAdvanced((s) => !s)}
          className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-semibold text-sm transition-all press ${
            showAdvanced || activeFiltersCount > 0
              ? 'bg-emerald-900 text-white shadow'
              : 'bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-200 border border-stone-300 dark:border-stone-600'
          }`}
        >
          <Filter size={16} />
          Filtres
          {activeFiltersCount > 0 && (
            <span className="px-1.5 py-0.5 rounded text-xs bg-yellow-400 text-emerald-900 font-bold">
              {activeFiltersCount}
            </span>
          )}
        </button>
        <button
          onClick={() => exportCsv(filtered)}
          title="Exporter le filtre actuel"
          className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-stone-100 dark:bg-stone-700 text-stone-700 dark:text-stone-200 text-sm font-semibold hover:bg-stone-200 transition-all press"
        >
          <Download size={16} />
          CSV ({filtered.length})
        </button>
      </div>

      {/* Panneau filtres avancés */}
      {showAdvanced && (
        <AdvancedFilters
          filters={filters}
          setFilters={setFilters}
          onReset={resetFilters}
          activeCount={activeFiltersCount}
        />
      )}

      {/* Résultats */}
      {filtered.length === 0 ? (
        <EmptyState filter={filters.status} total={counts.all} hasFilters={activeFiltersCount > 0 || filters.search.trim().length > 0} />
      ) : (
        <>
          <div className="flex items-center justify-between mb-3 text-sm text-stone-500 dark:text-stone-400">
            <span>{filtered.length} résultat{filtered.length > 1 ? 's' : ''}</span>
            <button
              onClick={selected.size === filtered.length ? clearSelection : selectAllVisible}
              className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-yellow-400 font-semibold hover:underline"
            >
              {selected.size === filtered.length ? <CheckSquare size={16} /> : <Square size={16} />}
              {selected.size === filtered.length ? 'Tout désélectionner' : 'Tout sélectionner'}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-6">
            {filtered.map((app) => (
              <ApplicationCard
                key={app.id}
                app={app}
                selected={selected.has(app.id)}
                onToggleSelect={() => toggleSelect(app.id)}
                onUpdate={onUpdate}
                onDelete={onDelete}
                onOpen={() => setDetailId(app.id)}
                onPrint={() => setPrintingApp(app)}
              />
            ))}
          </div>
        </>
      )}

      {/* Bulk action bar (sticky bottom) */}
      {selected.size > 0 && (
        <BulkActionsBar
          count={selected.size}
          onClear={clearSelection}
          onStatusChange={(status) => onBulkUpdate(Array.from(selected), { status })}
          onExport={() => exportCsv(apps.filter((a) => selected.has(a.id)))}
          onDelete={() => onBulkDelete(Array.from(selected))}
        />
      )}

      {/* Detail modal */}
      {detailApp && (
        <ApplicationDetailModal
          app={detailApp}
          onClose={() => setDetailId(null)}
          onUpdate={onUpdate}
          onAddNote={addNote}
          onDelete={onDelete}
          onPrint={() => setPrintingApp(detailApp)}
          adminEmail={adminEmail}
        />
      )}

      {/* Print area (rendu invisible, sauf pendant @media print) */}
      {printingApp && <PrintableApp app={printingApp} />}
    </>
  );
}

/* ======= Advanced filters panel ======= */
function AdvancedFilters({ filters, setFilters, onReset, activeCount }) {
  const toggleArray = (key, value) => {
    setFilters((f) => {
      const arr = f[key];
      const next = arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];
      return { ...f, [key]: next };
    });
  };

  return (
    <div className="mb-4 p-4 md:p-5 rounded-xl bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 shadow-sm">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Niveaux */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-2">
            Niveau d'études
          </label>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(LEVEL_LABELS).map(([key, label]) => (
              <Chip
                key={key}
                active={filters.levels.includes(key)}
                onClick={() => toggleArray('levels', key)}
              >
                {label}
              </Chip>
            ))}
          </div>
        </div>

        {/* Sources */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-2">
            Source de découverte
          </label>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(REFERRAL_LABELS).map(([key, label]) => (
              <Chip
                key={key}
                active={filters.sources.includes(key)}
                onClick={() => toggleArray('sources', key)}
              >
                {label}
              </Chip>
            ))}
          </div>
        </div>

        {/* Newsletter */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-2">
            Consent newsletter
          </label>
          <div className="flex gap-1.5">
            <Chip active={filters.newsletter === 'any'} onClick={() => setFilters((f) => ({ ...f, newsletter: 'any' }))}>Tous</Chip>
            <Chip active={filters.newsletter === 'yes'} onClick={() => setFilters((f) => ({ ...f, newsletter: 'yes' }))}>Oui</Chip>
            <Chip active={filters.newsletter === 'no'} onClick={() => setFilters((f) => ({ ...f, newsletter: 'no' }))}>Non</Chip>
          </div>
        </div>

        {/* Ville */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-2">
            Ville (contient)
          </label>
          <input
            type="text"
            placeholder="Nice, Cannes…"
            value={filters.citySearch}
            onChange={(e) => setFilters((f) => ({ ...f, citySearch: e.target.value }))}
            className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-stone-600 bg-stone-50 dark:bg-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>

        {/* Date from */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-2">
            Du
          </label>
          <input
            type="date"
            value={filters.dateFrom}
            onChange={(e) => setFilters((f) => ({ ...f, dateFrom: e.target.value }))}
            className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-stone-600 bg-stone-50 dark:bg-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>

        {/* Date to */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-2">
            Au
          </label>
          <input
            type="date"
            value={filters.dateTo}
            onChange={(e) => setFilters((f) => ({ ...f, dateTo: e.target.value }))}
            className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 dark:border-stone-600 bg-stone-50 dark:bg-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
      </div>

      {activeCount > 0 && (
        <div className="mt-4 pt-4 border-t border-stone-100 dark:border-stone-700 flex justify-end">
          <button
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-700 dark:text-red-400 hover:underline"
          >
            <X size={14} />
            Réinitialiser ({activeCount})
          </button>
        </div>
      )}
    </div>
  );
}

function Chip({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-all press ${
        active
          ? 'bg-emerald-900 text-white shadow'
          : 'bg-stone-100 dark:bg-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-200'
      }`}
    >
      {children}
    </button>
  );
}

/* ======= Bulk actions bar ======= */
function BulkActionsBar({ count, onClear, onStatusChange, onExport, onDelete }) {
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 admin-print-hide">
      <div className="flex items-center gap-2 bg-stone-900 text-white rounded-2xl shadow-2xl px-3 py-2 border border-stone-700">
        <span className="px-3 py-1 rounded-lg bg-emerald-900 text-yellow-200 text-sm font-bold">
          {count} sélectionnée{count > 1 ? 's' : ''}
        </span>

        <div className="hidden sm:flex items-center gap-1">
          <BulkBtn icon={Mail}        label="Contacté" onClick={() => onStatusChange('contacted')} color="blue" />
          <BulkBtn icon={CheckCircle2} label="Accepter" onClick={() => onStatusChange('accepted')} color="emerald" />
          <BulkBtn icon={XCircle}      label="Refuser" onClick={() => onStatusChange('rejected')} color="red" />
          <BulkBtn icon={Archive}      label="Archiver" onClick={() => onStatusChange('archived')} color="stone" />
        </div>

        {/* Mobile : dropdown statut */}
        <select
          onChange={(e) => { if (e.target.value) { onStatusChange(e.target.value); e.target.value = ''; } }}
          className="sm:hidden bg-stone-800 text-white text-sm rounded-lg px-2 py-1.5 border border-stone-700"
          defaultValue=""
        >
          <option value="" disabled>Statut…</option>
          <option value="contacted">Contacté</option>
          <option value="accepted">Accepter</option>
          <option value="rejected">Refuser</option>
          <option value="archived">Archiver</option>
        </select>

        <BulkBtn icon={Download} label="CSV" onClick={onExport} color="stone" />
        <BulkBtn icon={Trash2}   label="Suppr." onClick={onDelete} color="red" />

        <button
          onClick={onClear}
          title="Effacer la sélection"
          className="ml-1 p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-stone-700"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}

function BulkBtn({ icon: Icon, label, onClick, color }) {
  const colors = {
    emerald: 'hover:bg-emerald-700',
    red: 'hover:bg-red-700',
    blue: 'hover:bg-blue-700',
    stone: 'hover:bg-stone-700',
  };
  return (
    <button
      onClick={onClick}
      title={label}
      className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors ${colors[color] || ''}`}
    >
      <Icon size={14} />
      <span className="hidden md:inline">{label}</span>
    </button>
  );
}

/* ===========================================================
 * ApplicationCard (avec checkbox + clic → modal)
 * =========================================================== */
function ApplicationCard({ app, selected, onToggleSelect, onUpdate, onDelete, onOpen, onPrint }) {
  const status = STATUS[app.status] || STATUS.pending;
  const date = formatDate(app.created_at);
  const noteCount = notesCount(app.notes);

  return (
    <div
      className={`bg-white dark:bg-stone-800 rounded-xl border shadow-sm overflow-hidden transition-all hover:shadow-md ${
        selected ? 'ring-2 ring-emerald-600 border-emerald-300' : 'border-stone-200 dark:border-stone-700'
      }`}
    >
      {/* Header avec checkbox */}
      <div className="p-4 md:p-5 border-b border-stone-100 dark:border-stone-700">
        <div className="flex items-start justify-between gap-3 mb-2">
          <button
            onClick={(e) => { e.stopPropagation(); onToggleSelect(); }}
            className="flex-shrink-0 mt-1 text-emerald-700 dark:text-yellow-400 hover:scale-110 transition-transform"
            title={selected ? 'Désélectionner' : 'Sélectionner'}
          >
            {selected ? <CheckSquare size={18} /> : <Square size={18} className="text-stone-400" />}
          </button>
          <button
            onClick={onOpen}
            className="text-left min-w-0 flex-1 hover:text-emerald-900 dark:hover:text-yellow-400 transition-colors"
          >
            <h3 className="font-bold text-stone-800 dark:text-stone-100 text-lg leading-tight truncate">
              {app.first_name} {app.last_name}
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">{date}</p>
          </button>
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border flex-shrink-0 ${status.color}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`}></span>
            {status.label}
          </span>
        </div>

        <div className="space-y-1.5 text-sm pl-7">
          <a href={`mailto:${app.email}`} onClick={(e) => e.stopPropagation()} className="flex items-center gap-2 text-stone-700 dark:text-stone-200 hover:text-emerald-900 dark:hover:text-yellow-400 transition-colors truncate">
            <Mail size={14} className="flex-shrink-0 text-stone-400" />
            <span className="truncate">{app.email}</span>
          </a>
          {app.phone && (
            <a href={`tel:${app.phone}`} onClick={(e) => e.stopPropagation()} className="flex items-center gap-2 text-stone-700 dark:text-stone-200 hover:text-emerald-900 dark:hover:text-yellow-400 transition-colors">
              <Phone size={14} className="flex-shrink-0 text-stone-400" />
              {app.phone}
            </a>
          )}
        </div>
      </div>

      {/* Body cliquable */}
      <button onClick={onOpen} className="w-full text-left p-4 md:p-5 space-y-2 text-sm hover:bg-stone-50 dark:hover:bg-stone-900/30 transition-colors">
        <InfoRow icon={GraduationCap} label="Parcours">
          <div className="truncate">{app.institution}</div>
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

        {noteCount > 0 && (
          <div className="pt-2 mt-2 border-t border-stone-100 dark:border-stone-700 flex items-center gap-2 text-xs text-emerald-700 dark:text-yellow-400 font-semibold">
            <History size={12} />
            {noteCount} note{noteCount > 1 ? 's' : ''} interne{noteCount > 1 ? 's' : ''}
          </div>
        )}

        <p className="text-xs text-emerald-700 dark:text-yellow-400 font-semibold pt-2 inline-flex items-center gap-1">
          Voir le détail <ChevronDown size={12} className="rotate-[-90deg]" />
        </p>
      </button>

      {/* Quick actions */}
      <div className="p-3 md:p-4 bg-stone-50 dark:bg-stone-900/50 border-t border-stone-100 dark:border-stone-700 grid grid-cols-3 gap-2">
        {app.status === 'pending' ? (
          <ActionBtn onClick={() => onUpdate(app.id, { status: 'contacted' })} color="blue" icon={Mail}>Contacté</ActionBtn>
        ) : (
          <ActionBtn onClick={() => onUpdate(app.id, { status: 'pending' })} color="stone" icon={ArrowLeft}>Re-attente</ActionBtn>
        )}
        <ActionBtn onClick={() => onUpdate(app.id, { status: 'accepted' })} color="emerald" icon={CheckCircle2} disabled={app.status === 'accepted'}>Accepter</ActionBtn>
        <ActionBtn onClick={() => onUpdate(app.id, { status: 'rejected' })} color="red" icon={XCircle} disabled={app.status === 'rejected'}>Refuser</ActionBtn>
      </div>
    </div>
  );
}

/* ===========================================================
 * ApplicationDetailModal — vue plein écran avec tout
 * =========================================================== */
function ApplicationDetailModal({ app, onClose, onUpdate, onAddNote, onDelete, onPrint, adminEmail }) {
  const [newNote, setNewNote] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const status = STATUS[app.status] || STATUS.pending;
  const notes = parseNotes(app.notes);

  // Esc pour fermer
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const handleAddNote = async () => {
    if (!newNote.trim()) return;
    setSavingNote(true);
    await onAddNote(app.id, newNote);
    setNewNote('');
    setSavingNote(false);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-2 md:p-6 bg-black/60 backdrop-blur-sm admin-print-hide" onClick={onClose}>
      <div
        className="bg-white dark:bg-stone-800 rounded-2xl shadow-2xl border border-stone-200 dark:border-stone-700 w-full max-w-3xl max-h-[95vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-stone-200 dark:border-stone-700 flex items-start justify-between gap-3 flex-shrink-0">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl md:text-2xl font-bold text-stone-800 dark:text-stone-100 truncate">
                {app.first_name} {app.last_name}
              </h2>
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${status.color}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`}></span>
                {status.label}
              </span>
            </div>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              Candidature reçue le {formatDate(app.created_at)}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={onPrint}
              title="Imprimer / Sauvegarder PDF"
              className="p-2 rounded-lg text-stone-500 hover:text-emerald-700 dark:hover:text-yellow-400 hover:bg-stone-100 dark:hover:bg-stone-700 transition-colors"
            >
              <Printer size={18} />
            </button>
            <button
              onClick={onClose}
              title="Fermer (Esc)"
              className="p-2 rounded-lg text-stone-500 hover:text-red-700 hover:bg-stone-100 dark:hover:bg-stone-700 transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Body scrollable */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {/* Contact */}
          <Section title="Contact">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <a href={`mailto:${app.email}`} className="flex items-center gap-2 p-3 rounded-lg bg-stone-50 dark:bg-stone-900 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors">
                <Mail size={16} className="text-emerald-700 dark:text-yellow-400" />
                <span className="text-sm font-semibold text-stone-700 dark:text-stone-200 truncate">{app.email}</span>
              </a>
              {app.phone && (
                <a href={`tel:${app.phone}`} className="flex items-center gap-2 p-3 rounded-lg bg-stone-50 dark:bg-stone-900 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors">
                  <Phone size={16} className="text-emerald-700 dark:text-yellow-400" />
                  <span className="text-sm font-semibold text-stone-700 dark:text-stone-200">{app.phone}</span>
                </a>
              )}
            </div>
          </Section>

          {/* Parcours */}
          <Section title="Parcours universitaire">
            <DetailRow label="Établissement" value={app.institution} />
            <DetailRow label="Niveau" value={LEVEL_LABELS[app.study_level] || app.study_level} />
            {app.field_of_study && <DetailRow label="Filière" value={app.field_of_study} />}
            {app.arrival_year && <DetailRow label="Année d'arrivée" value={app.arrival_year} />}
          </Section>

          {/* Localisation & source */}
          {(app.city || app.referral_source) && (
            <Section title="Contexte">
              {app.city && <DetailRow label="Ville" value={app.city} />}
              {app.referral_source && <DetailRow label="Comment nous a-t-il/elle connus ?" value={REFERRAL_LABELS[app.referral_source] || app.referral_source} />}
              <DetailRow label="Newsletter" value={app.consent_newsletter ? '✅ Inscrit' : '— Non'} />
              <DetailRow label="Locale" value={app.locale || 'fr'} />
            </Section>
          )}

          {/* Motivation */}
          <Section title="Motivation">
            <p className="text-sm text-stone-700 dark:text-stone-200 leading-relaxed whitespace-pre-wrap p-3 rounded-lg bg-stone-50 dark:bg-stone-900 border border-stone-100 dark:border-stone-700">
              {app.motivation}
            </p>
          </Section>

          {/* Notes historique */}
          <Section title={`Historique des notes (${notes.length})`} icon={History}>
            {notes.length === 0 ? (
              <p className="text-sm text-stone-500 italic px-3">Aucune note pour le moment.</p>
            ) : (
              <div className="space-y-2">
                {notes.map((n, i) => (
                  <div key={i} className="p-3 rounded-lg bg-yellow-50 dark:bg-yellow-900/10 border border-yellow-200 dark:border-yellow-800/50">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                        <Clock size={12} />
                        {n.ts ? formatDate(n.ts) : <span className="italic">date inconnue (note legacy)</span>}
                      </div>
                      <span className="text-xs text-stone-400 truncate">{n.author === 'legacy' ? 'archive' : (n.author || 'admin')}</span>
                    </div>
                    <p className="text-sm text-stone-700 dark:text-stone-200 whitespace-pre-wrap">{n.text}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-3">
              <textarea
                rows={2}
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Ajouter une nouvelle note (Ctrl+Entrée pour enregistrer)…"
                onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') handleAddNote(); }}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-stone-600 bg-white dark:bg-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 resize-none"
              />
              <button
                onClick={handleAddNote}
                disabled={savingNote || !newNote.trim()}
                className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed press"
              >
                {savingNote ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                Ajouter la note
              </button>
            </div>
          </Section>
        </div>

        {/* Footer actions */}
        <div className="border-t border-stone-200 dark:border-stone-700 px-5 py-4 flex flex-wrap gap-2 justify-between flex-shrink-0">
          <div className="flex flex-wrap gap-2">
            {app.status === 'pending' && (
              <ActionBtn onClick={() => onUpdate(app.id, { status: 'contacted' })} color="blue" icon={Mail}>Contacté</ActionBtn>
            )}
            <ActionBtn onClick={() => onUpdate(app.id, { status: 'accepted' })} color="emerald" icon={CheckCircle2} disabled={app.status === 'accepted'}>Accepter</ActionBtn>
            <ActionBtn onClick={() => onUpdate(app.id, { status: 'rejected' })} color="red" icon={XCircle} disabled={app.status === 'rejected'}>Refuser</ActionBtn>
            <ActionBtn onClick={() => onUpdate(app.id, { status: 'archived' })} color="stone" icon={Archive} disabled={app.status === 'archived'}>Archiver</ActionBtn>
          </div>
          <button
            onClick={() => { onDelete(app.id, `${app.first_name} ${app.last_name}`); onClose(); }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-red-700 dark:text-red-400 bg-transparent hover:bg-red-50 dark:hover:bg-red-900/20 border border-dashed border-red-300 dark:border-red-800 transition-all press"
          >
            <Trash2 size={14} />
            Supprimer
          </button>
        </div>
      </div>
    </div>
  );
}

/* ======= Printable view (caché à l'écran, visible @media print) ======= */
function PrintableApp({ app }) {
  const status = STATUS[app.status] || STATUS.pending;
  const notes = parseNotes(app.notes);

  return (
    <div className="admin-print-area" style={{ display: 'block' }}>
      <div style={{ fontFamily: 'Georgia, serif', maxWidth: '720px', margin: '0 auto', padding: '24px' }}>
        <div style={{ borderBottom: '3px solid #064e3b', paddingBottom: '12px', marginBottom: '20px' }}>
          <h1 style={{ margin: 0, color: '#064e3b', fontSize: '24px' }}>AEM Nice-PACA</h1>
          <p style={{ margin: '4px 0 0', color: '#78716c', fontSize: '13px' }}>
            Candidature d'adhésion · Imprimé le {formatDate(new Date().toISOString())}
          </p>
        </div>

        <h2 style={{ margin: '0 0 4px', fontSize: '20px' }}>{app.first_name} {app.last_name}</h2>
        <p style={{ margin: 0, color: '#57534e', fontSize: '13px' }}>
          Statut : <strong>{status.label}</strong> · Reçue le {formatDate(app.created_at)}
        </p>

        <PrintSection label="Contact">
          <PrintRow k="Email" v={app.email} />
          {app.phone && <PrintRow k="Téléphone" v={app.phone} />}
        </PrintSection>

        <PrintSection label="Parcours universitaire">
          <PrintRow k="Établissement" v={app.institution} />
          <PrintRow k="Niveau" v={LEVEL_LABELS[app.study_level] || app.study_level} />
          {app.field_of_study && <PrintRow k="Filière" v={app.field_of_study} />}
          {app.arrival_year && <PrintRow k="Année d'arrivée" v={app.arrival_year} />}
        </PrintSection>

        {(app.city || app.referral_source) && (
          <PrintSection label="Contexte">
            {app.city && <PrintRow k="Ville" v={app.city} />}
            {app.referral_source && <PrintRow k="Source" v={REFERRAL_LABELS[app.referral_source] || app.referral_source} />}
            <PrintRow k="Newsletter" v={app.consent_newsletter ? 'Oui' : 'Non'} />
          </PrintSection>
        )}

        <PrintSection label="Motivation">
          <p style={{ margin: 0, fontSize: '13px', lineHeight: '1.6', whiteSpace: 'pre-wrap' }}>{app.motivation}</p>
        </PrintSection>

        {notes.length > 0 && (
          <PrintSection label={`Notes internes (${notes.length})`}>
            {notes.map((n, i) => (
              <div key={i} style={{ marginBottom: '8px', paddingBottom: '8px', borderBottom: '1px dashed #e7e5e4' }}>
                <p style={{ margin: '0 0 2px', fontSize: '11px', color: '#78716c' }}>
                  {n.ts ? formatDate(n.ts) : 'Date inconnue'} — {n.author === 'legacy' ? 'archive' : (n.author || 'admin')}
                </p>
                <p style={{ margin: 0, fontSize: '13px', whiteSpace: 'pre-wrap' }}>{n.text}</p>
              </div>
            ))}
          </PrintSection>
        )}

        <p style={{ marginTop: '24px', textAlign: 'center', fontSize: '10px', color: '#a8a29e' }}>
          AEM Nice-PACA · 7 Boulevard Auguste Raynaud, 06100 Nice · Document confidentiel
        </p>
      </div>
    </div>
  );
}

function PrintSection({ label, children }) {
  return (
    <div style={{ marginTop: '16px' }}>
      <h3 style={{ margin: '0 0 8px', fontSize: '13px', color: '#064e3b', textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: '1px solid #e7e5e4', paddingBottom: '4px' }}>
        {label}
      </h3>
      {children}
    </div>
  );
}

function PrintRow({ k, v }) {
  return (
    <p style={{ margin: '2px 0', fontSize: '13px' }}>
      <strong style={{ color: '#57534e', display: 'inline-block', minWidth: '120px' }}>{k} :</strong> {v}
    </p>
  );
}

function Section({ title, icon: Icon, children }) {
  return (
    <section>
      <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-2 flex items-center gap-1.5">
        {Icon && <Icon size={12} />}
        {title}
      </h3>
      <div className="space-y-1">{children}</div>
    </section>
  );
}

function DetailRow({ label, value }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3 py-1.5 px-3 rounded hover:bg-stone-50 dark:hover:bg-stone-900/30">
      <span className="text-xs font-semibold text-stone-500 dark:text-stone-400 sm:min-w-[150px]">{label}</span>
      <span className="text-sm text-stone-700 dark:text-stone-200">{value}</span>
    </div>
  );
}

/* ===========================================================
 * NewsletterView — gestion des abonnés newsletter
 * =========================================================== */
function NewsletterView({ subs, loading, onDelete, onBulkDelete }) {
  const [filters, setFilters] = useState({
    confirmed: 'any',  // any | yes | no
    search: '',
    source: 'any',
    dateFrom: '',
    dateTo: '',
  });
  const [selected, setSelected] = useState(new Set());

  const counts = useMemo(() => ({
    all: subs.length,
    confirmed: subs.filter((s) => s.confirmed).length,
    pending: subs.filter((s) => !s.confirmed).length,
  }), [subs]);

  const sources = useMemo(() => {
    const set = new Set();
    subs.forEach((s) => { if (s.source) set.add(s.source); });
    return Array.from(set).sort();
  }, [subs]);

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const fromTs = filters.dateFrom ? new Date(filters.dateFrom + 'T00:00:00').getTime() : null;
    const toTs = filters.dateTo ? new Date(filters.dateTo + 'T23:59:59').getTime() : null;
    return subs.filter((s) => {
      if (filters.confirmed === 'yes' && !s.confirmed) return false;
      if (filters.confirmed === 'no' && s.confirmed) return false;
      if (filters.source !== 'any' && s.source !== filters.source) return false;
      if (q && !s.email.toLowerCase().includes(q)) return false;
      const ts = new Date(s.created_at).getTime();
      if (fromTs && ts < fromTs) return false;
      if (toTs && ts > toTs) return false;
      return true;
    });
  }, [subs, filters]);

  // Cleanup selected si row supprimée
  useEffect(() => {
    setSelected((prev) => {
      const known = new Set(subs.map((s) => s.id));
      const next = new Set();
      let changed = false;
      prev.forEach((id) => { if (known.has(id)) next.add(id); else changed = true; });
      return changed ? next : prev;
    });
  }, [subs]);

  const toggleSelect = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };
  const selectAllVisible = () => setSelected(new Set(filtered.map((s) => s.id)));
  const clearSelection = () => setSelected(new Set());

  const exportCsv = (rows) => {
    const headers = ['Email', 'Date inscription', 'Confirmé', 'Date confirmation', 'Source', 'Locale'];
    const csvRows = rows.map((s) => [
      s.email,
      formatDate(s.created_at),
      s.confirmed ? 'Oui' : 'Non',
      s.confirmed_at ? formatDate(s.confirmed_at) : '',
      SOURCE_LABELS[s.source] || s.source || '',
      s.locale || '',
    ]);
    const csv = [headers, ...csvRows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aem-newsletter-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-stone-500">
        <Loader2 size={32} className="animate-spin mb-3" />
        Chargement des abonnés…
      </div>
    );
  }

  return (
    <>
      {/* Stats bar */}
      <div className="grid grid-cols-3 gap-3 md:gap-4 mb-4">
        <KpiCard icon={Newspaper} label="Total"     value={counts.all}       color="purple" />
        <KpiCard icon={CheckCircle2} label="Confirmés" value={counts.confirmed} color="emerald" />
        <KpiCard icon={Clock}       label="En attente" value={counts.pending}   color="yellow" />
      </div>

      {/* Filter tabs */}
      <div className="flex flex-wrap gap-2 mb-4">
        <FilterTab label="Tous"      count={counts.all}       active={filters.confirmed === 'any'} onClick={() => setFilters((f) => ({ ...f, confirmed: 'any' }))} />
        <FilterTab label="Confirmés" count={counts.confirmed} active={filters.confirmed === 'yes'} onClick={() => setFilters((f) => ({ ...f, confirmed: 'yes' }))} dot="bg-emerald-500" />
        <FilterTab label="En attente" count={counts.pending}  active={filters.confirmed === 'no'}  onClick={() => setFilters((f) => ({ ...f, confirmed: 'no' }))}  dot="bg-yellow-500" />
      </div>

      {/* Search + filters + export */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-2 mb-4">
        <div className="relative md:col-span-5">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            placeholder="Rechercher par email…"
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
            className="w-full pl-11 pr-4 py-3 rounded-lg border border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-800 text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
        <select
          value={filters.source}
          onChange={(e) => setFilters((f) => ({ ...f, source: e.target.value }))}
          className="md:col-span-2 px-3 py-3 rounded-lg border border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-800 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-600"
        >
          <option value="any">Toutes sources</option>
          {sources.map((s) => (
            <option key={s} value={s}>{SOURCE_LABELS[s] || s}</option>
          ))}
        </select>
        <input
          type="date"
          value={filters.dateFrom}
          onChange={(e) => setFilters((f) => ({ ...f, dateFrom: e.target.value }))}
          title="Du"
          className="md:col-span-2 px-3 py-3 rounded-lg border border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
        />
        <input
          type="date"
          value={filters.dateTo}
          onChange={(e) => setFilters((f) => ({ ...f, dateTo: e.target.value }))}
          title="Au"
          className="md:col-span-2 px-3 py-3 rounded-lg border border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
        />
        <button
          onClick={() => exportCsv(filtered)}
          className="md:col-span-1 inline-flex items-center justify-center gap-2 px-3 py-3 rounded-lg bg-stone-100 dark:bg-stone-700 text-stone-700 dark:text-stone-200 text-sm font-semibold hover:bg-stone-200 transition-all press"
          title="Exporter CSV"
        >
          <Download size={16} />
        </button>
      </div>

      {/* Toolbar sélection */}
      {filtered.length > 0 && (
        <div className="flex items-center justify-between mb-3 text-sm text-stone-500 dark:text-stone-400">
          <span>{filtered.length} abonné{filtered.length > 1 ? 's' : ''}</span>
          <button
            onClick={selected.size === filtered.length ? clearSelection : selectAllVisible}
            className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-yellow-400 font-semibold hover:underline"
          >
            {selected.size === filtered.length ? <CheckSquare size={16} /> : <Square size={16} />}
            {selected.size === filtered.length ? 'Tout désélectionner' : 'Tout sélectionner'}
          </button>
        </div>
      )}

      {/* Liste */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 text-stone-500 dark:text-stone-400">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-stone-100 dark:bg-stone-800 mb-4">
            <Newspaper size={24} />
          </div>
          <p className="font-bold text-lg text-stone-700 dark:text-stone-200">
            {subs.length === 0 ? 'Aucun abonné pour le moment' : 'Aucun résultat'}
          </p>
          <p className="text-sm mt-1">
            {subs.length === 0
              ? 'Les inscriptions newsletter apparaîtront ici.'
              : 'Essaye d\'ajuster les filtres.'}
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-stone-800 rounded-xl border border-stone-200 dark:border-stone-700 overflow-hidden">
          <div className="divide-y divide-stone-100 dark:divide-stone-700">
            {filtered.map((sub) => (
              <SubscriberRow
                key={sub.id}
                sub={sub}
                selected={selected.has(sub.id)}
                onToggleSelect={() => toggleSelect(sub.id)}
                onDelete={() => onDelete(sub.id, sub.email)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Bulk bar */}
      {selected.size > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 admin-print-hide">
          <div className="flex items-center gap-2 bg-stone-900 text-white rounded-2xl shadow-2xl px-3 py-2 border border-stone-700">
            <span className="px-3 py-1 rounded-lg bg-emerald-900 text-yellow-200 text-sm font-bold">
              {selected.size} sélectionné{selected.size > 1 ? 's' : ''}
            </span>
            <BulkBtn icon={Download} label="CSV" onClick={() => exportCsv(subs.filter((s) => selected.has(s.id)))} color="stone" />
            <BulkBtn icon={Trash2} label="Suppr." onClick={() => onBulkDelete(Array.from(selected))} color="red" />
            <button
              onClick={clearSelection}
              className="ml-1 p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-stone-700"
              title="Effacer la sélection"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function SubscriberRow({ sub, selected, onToggleSelect, onDelete }) {
  return (
    <div className={`flex items-center gap-3 px-3 md:px-4 py-3 transition-colors ${selected ? 'bg-emerald-50 dark:bg-emerald-900/20' : 'hover:bg-stone-50 dark:hover:bg-stone-900/30'}`}>
      <button
        onClick={onToggleSelect}
        className="flex-shrink-0 text-emerald-700 dark:text-yellow-400"
      >
        {selected ? <CheckSquare size={18} /> : <Square size={18} className="text-stone-400" />}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <a href={`mailto:${sub.email}`} className="font-semibold text-stone-800 dark:text-stone-100 hover:text-emerald-900 dark:hover:text-yellow-400 truncate">
            {sub.email}
          </a>
          {sub.confirmed ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border border-emerald-300 bg-emerald-100 text-emerald-900">
              <CheckCircle2 size={10} /> Confirmé
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border border-yellow-300 bg-yellow-100 text-yellow-900">
              <Clock size={10} /> En attente
            </span>
          )}
        </div>
        <div className="text-xs text-stone-500 dark:text-stone-400 mt-0.5 flex items-center gap-3 flex-wrap">
          <span>Inscrit le {formatDateShort(sub.created_at)}</span>
          {sub.confirmed_at && <span>· Confirmé le {formatDateShort(sub.confirmed_at)}</span>}
          {sub.source && <span>· Source : <strong>{SOURCE_LABELS[sub.source] || sub.source}</strong></span>}
          {sub.locale && <span>· {sub.locale.toUpperCase()}</span>}
        </div>
      </div>

      <button
        onClick={onDelete}
        className="flex-shrink-0 p-2 rounded-lg text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
        title="Supprimer (RGPD)"
      >
        <Trash2 size={16} />
      </button>
    </div>
  );
}

/* ===========================================================
 * NotificationBell — clochette + dropdown des dernières arrivées
 * =========================================================== */
function NotificationBell({ count, open, onToggle, onClose, newApps, newSubs, onClear, onJump }) {
  const ref = useRef(null);

  // Click outside to close
  useEffect(() => {
    if (!open) return;
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onClose();
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open, onClose]);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={onToggle}
        className="relative inline-flex items-center justify-center w-10 h-10 rounded-lg bg-stone-100 dark:bg-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-200 transition-all press"
        title={count > 0 ? `${count} nouveauté${count > 1 ? 's' : ''}` : 'Notifications'}
      >
        <Bell size={18} />
        {count > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center animate-pulse">
            {count > 9 ? '9+' : count}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-h-[70vh] bg-white dark:bg-stone-800 rounded-xl border border-stone-200 dark:border-stone-700 shadow-2xl overflow-hidden flex flex-col z-40">
          <div className="px-4 py-3 border-b border-stone-200 dark:border-stone-700 flex items-center justify-between">
            <h3 className="font-bold text-stone-800 dark:text-stone-100">Notifications</h3>
            {count > 0 && (
              <button
                onClick={onClear}
                className="text-xs font-semibold text-emerald-700 dark:text-yellow-400 hover:underline"
              >
                Tout marquer lu
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto">
            {newApps.length === 0 && newSubs.length === 0 ? (
              <div className="p-8 text-center text-sm text-stone-500">
                <Bell size={28} className="mx-auto mb-2 opacity-30" />
                Tout est calme par ici.
              </div>
            ) : (
              <>
                {newApps.map((n) => (
                  <button
                    key={'a-' + n.id}
                    onClick={() => onJump('applications')}
                    className="w-full text-left px-4 py-3 hover:bg-stone-50 dark:hover:bg-stone-900/50 border-b border-stone-100 dark:border-stone-700 flex gap-2"
                  >
                    <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-yellow-400 flex items-center justify-center flex-shrink-0">
                      <Users size={14} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-stone-800 dark:text-stone-100 truncate">{n.label}</p>
                      <p className="text-xs text-stone-500 dark:text-stone-400">Nouvelle candidature · {formatDateShort(n.ts)}</p>
                    </div>
                  </button>
                ))}
                {newSubs.map((n) => (
                  <button
                    key={'s-' + n.id}
                    onClick={() => onJump('newsletter')}
                    className="w-full text-left px-4 py-3 hover:bg-stone-50 dark:hover:bg-stone-900/50 border-b border-stone-100 dark:border-stone-700 flex gap-2"
                  >
                    <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 flex items-center justify-center flex-shrink-0">
                      <Newspaper size={14} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-stone-800 dark:text-stone-100 truncate">{n.label}</p>
                      <p className="text-xs text-stone-500 dark:text-stone-400">Nouvel abonné · {formatDateShort(n.ts)}</p>
                    </div>
                  </button>
                ))}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ===========================================================
 * Toast container
 * =========================================================== */
function ToastContainer({ toasts, onDismiss }) {
  return (
    <div className="fixed top-20 right-4 z-50 space-y-2 max-w-sm admin-print-hide">
      {toasts.map((t) => (
        <button
          key={t.id}
          onClick={() => { t.onClick?.(); onDismiss(t.id); }}
          className={`block w-full text-left px-4 py-3 rounded-xl shadow-lg border animate-[slideIn_0.2s_ease-out] ${
            t.kind === 'error'   ? 'bg-red-600 text-white border-red-700' :
            t.kind === 'success' ? 'bg-emerald-600 text-white border-emerald-700' :
            t.kind === 'app'     ? 'bg-emerald-700 text-white border-emerald-800' :
            t.kind === 'sub'     ? 'bg-purple-600 text-white border-purple-700' :
                                   'bg-stone-800 text-white border-stone-700'
          }`}
        >
          <div className="flex items-start gap-2">
            <span className="text-sm font-semibold flex-1">{t.text}</span>
            <X size={14} className="opacity-70 flex-shrink-0 mt-0.5" onClick={(e) => { e.stopPropagation(); onDismiss(t.id); }} />
          </div>
        </button>
      ))}
    </div>
  );
}

/* ===========================================================
 * Shared UI helpers
 * =========================================================== */
function FullScreen({ children }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-100 dark:bg-stone-900 p-4">
      {children}
    </div>
  );
}

function ViewTab({ active, onClick, icon: Icon, label, badge, badgeColor = 'bg-emerald-600' }) {
  return (
    <button
      onClick={onClick}
      className={`relative inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-all whitespace-nowrap ${
        active
          ? 'border-emerald-700 dark:border-yellow-400 text-emerald-900 dark:text-yellow-400'
          : 'border-transparent text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
      }`}
    >
      <Icon size={16} />
      {label}
      {badge > 0 && (
        <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold text-white ${badgeColor}`}>
          {badge}
        </span>
      )}
    </button>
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
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed press ${colors[color]}`}
    >
      <Icon size={14} />
      <span>{children}</span>
    </button>
  );
}

function EmptyState({ filter, total, hasFilters }) {
  const messages = {
    all: total === 0
      ? { t: 'Aucune candidature pour le moment', s: 'Les nouvelles candidatures apparaîtront ici.' }
      : { t: 'Aucun résultat', s: 'Essaye d\'ajuster les filtres ou la recherche.' },
    pending: { t: 'Rien à traiter 🎉', s: 'Toutes les candidatures ont été traitées. Bon boulot !' },
    contacted: { t: 'Aucun candidat en cours', s: 'Personne n\'est actuellement en attente de réponse.' },
    accepted: { t: 'Aucun candidat accepté', s: 'Les candidats acceptés apparaîtront ici.' },
    rejected: { t: 'Aucun candidat refusé', s: 'Les candidats refusés apparaîtront ici.' },
    archived: { t: 'Aucune candidature archivée', s: 'Les candidatures archivées apparaîtront ici.' },
  };
  let msg = messages[filter] || messages.all;
  if (hasFilters && total > 0) {
    msg = { t: 'Aucun résultat avec ces filtres', s: 'Essaye de relâcher quelques critères.' };
  }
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
