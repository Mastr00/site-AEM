import { createClient } from '@supabase/supabase-js';

/**
 * Supabase client for the AEM Nice-PACA site.
 *
 * Uses the PUBLISHABLE (anon) key — safe to expose in frontend code. All
 * access is guarded by Row-Level-Security:
 *   - `anon` or signed-in users can INSERT into membership_applications
 *     ONLY if consent_privacy = true
 *   - Only authenticated users whose email is in the admin allow-list
 *     can SELECT / UPDATE (see admin_rls migration)
 *
 * Env vars override the defaults for flexibility (e.g. staging project).
 */

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL ||
  'https://rgexrfokgfcvvdodjjdd.supabase.co';

const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_0GbbesO-NS6y9cu99dX08A_L9I_Yg2h';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    // Persist the admin session across reloads (stored in localStorage)
    persistSession: true,
    autoRefreshToken: true,
    // Auto-detect the `?code=...` returned by magic links
    detectSessionInUrl: true,
    // PKCE : le magic link envoie un `code` court qui n'est exchangeable
    // qu'avec le `code_verifier` stocke en localStorage par le navigateur
    // qui a initie le flow. Meme si un attaquant intercepte le lien,
    // il ne peut pas le consommer (pas de verifier chez lui).
    flowType: 'pkce',
  },
});

/**
 * Email addresses allowed to access /admin. Must match the RLS policy on the
 * `membership_applications` table — editing this list in the frontend alone
 * is NOT enough, you must also update the RLS policy in Supabase.
 */
export const ADMIN_EMAILS = ['aem.nice.contact@gmail.com'];

export const isAdminEmail = (email) =>
  !!email && ADMIN_EMAILS.map((e) => e.toLowerCase()).includes(email.toLowerCase());
