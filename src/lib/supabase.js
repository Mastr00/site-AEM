import { createClient } from '@supabase/supabase-js';

/**
 * Supabase client for the public-facing website.
 *
 * Uses the PUBLISHABLE key (safe to expose in frontend code). All write access
 * is guarded by Row-Level-Security policies — anon can only INSERT into
 * `membership_applications` and only when consent_privacy is true. Nothing
 * is readable from the public JS client.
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
    persistSession: false,
    autoRefreshToken: false,
  },
});
