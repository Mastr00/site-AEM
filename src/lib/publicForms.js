import { supabase } from './supabase';

/**
 * Envoie un formulaire public à une Edge Function.
 * Retourne null si tout va bien, sinon un code d'erreur.
 * `mountedAt` : le serveur ignore en silence ce qui arrive en moins de 3 s ;
 * on patiente donc plutôt que de perdre l'envoi d'une personne rapide.
 */
export async function submitPublicForm(fn, payload, mountedAt) {
  const wait = 3100 - (Date.now() - mountedAt);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  const { data, error } = await supabase.functions.invoke(fn, {
    body: { ...payload, elapsed_ms: Date.now() - mountedAt },
  });
  if (!error) return data?.error || null;
  const body = await error.context?.json?.().catch(() => null);
  return body?.error || 'network';
}
