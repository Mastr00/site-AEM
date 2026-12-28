import { supabase, isAdminEmail } from './supabase';

/**
 * Compte admin de la personne connectée, ou null si elle n'en a pas.
 * `ready: false` : les migrations 017 et 018 ne sont pas encore appliquées.
 * L'ancienne adresse unique continue alors de fonctionner et les onglets
 * qui dépendent des nouvelles tables restent masqués.
 */
export async function loadAdminAccount(email) {
  const { data, error } = await supabase
    .from('admin_users').select('email, full_name, role, active').eq('email', email.toLowerCase()).maybeSingle();
  if (error) {
    const tableMissing = error.code === 'PGRST205' || error.code === '42P01';
    if (!tableMissing) throw error;
    return isAdminEmail(email) ? { email, full_name: email, role: 'owner', ready: false } : null;
  }
  return data?.active ? { ...data, ready: true } : null;
}

/** Ajoute au journal ce que la base ne voit pas seule : 'login', 'logout', 'export'. */
export const logAdminEvent = (action, note) =>
  supabase.rpc('log_admin_event', { p_action: action, p_note: note });

export const inputCls =
  'w-full px-3.5 py-2.5 rounded-lg border border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-600';
export const primaryBtn =
  'px-4 py-2.5 rounded-lg bg-emerald-900 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors disabled:opacity-60';
export const secondaryBtn =
  'px-4 py-2.5 rounded-lg bg-stone-100 dark:bg-stone-700 text-stone-700 dark:text-stone-200 text-sm font-semibold hover:bg-stone-200 transition-colors disabled:opacity-60';
export const dangerBtn =
  'px-3 py-2 rounded-lg text-red-700 dark:text-red-300 text-sm font-semibold hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors';
