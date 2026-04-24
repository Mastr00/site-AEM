import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, Loader2, Home, Mail } from 'lucide-react';
import { supabase } from '../src/lib/supabase';
import { haptic } from '../src/lib/feedback';

/**
 * Page /newsletter/unsubscribe?token=<uuid>
 *
 * Appelée quand l'utilisateur clique sur le lien de désinscription en bas
 * d'une newsletter. Lit `?token=` dans l'URL, appelle l'Edge Function
 * `newsletter-unsubscribe`, puis affiche un état clair.
 *
 * RGPD : la suppression est *réelle* (la ligne est supprimée, pas flaggée).
 * Idempotent : cliquer plusieurs fois = même écran, pas d'erreur.
 */
export default function NewsletterUnsubscribe({ navigate }) {
  const [status, setStatus] = useState('pending'); // pending | ok | already | invalid | error
  const [email, setEmail] = useState('');

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      const token = new URLSearchParams(window.location.search).get('token');
      if (!token) {
        setStatus('invalid');
        return;
      }

      try {
        const { data, error } = await supabase.functions.invoke('newsletter-unsubscribe', {
          body: { token },
        });

        if (cancelled) return;

        if (error) {
          const code = error.context?.status;
          if (code === 400) setStatus('invalid');
          else setStatus('error');
          haptic('error');
          return;
        }

        if (data?.ok) {
          if (data.alreadyRemoved) {
            setStatus('already');
          } else {
            setEmail(data.email || '');
            setStatus('ok');
          }
          return;
        }
        setStatus('error');
        haptic('error');
      } catch (err) {
        console.error('[NewsletterUnsubscribe] failed:', err);
        if (!cancelled) {
          setStatus('error');
          haptic('error');
        }
      }
    };

    run();
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="pt-10 min-h-screen animate-fade-in">
      <div className="container mx-auto px-4 py-20">
        <div className="max-w-lg mx-auto text-center">
          {status === 'pending' && (
            <>
              <Loader2 size={48} className="mx-auto mb-6 text-emerald-600 animate-spin" />
              <h1 className="text-2xl font-serif font-bold text-emerald-900 dark:text-yellow-400 mb-2">
                Désinscription en cours…
              </h1>
              <p className="text-stone-600 dark:text-stone-400">
                Un instant, on traite votre demande.
              </p>
            </>
          )}

          {status === 'ok' && (
            <>
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-emerald-100 dark:bg-emerald-900/30 border-4 border-emerald-500 mb-6 animate-scale-in">
                <CheckCircle2 size={44} className="text-emerald-600 dark:text-emerald-400" />
              </div>
              <h1 className="text-3xl md:text-4xl font-serif font-bold text-emerald-900 dark:text-yellow-400 mb-3">
                Désinscription confirmée
              </h1>
              <p className="text-stone-600 dark:text-stone-300 mb-8 leading-relaxed">
                {email ? <><span className="font-semibold text-stone-800 dark:text-stone-100">{email}</span><br/></> : null}
                Vous ne recevrez plus nos newsletters. Conformément au RGPD, votre adresse a été supprimée de nos listes.
                <br /><br />
                <span className="text-sm text-stone-500 dark:text-stone-400">
                  Si vous changez d'avis, vous pouvez toujours vous réinscrire depuis la page d'accueil.
                </span>
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  onClick={() => navigate('home')}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-900 text-white rounded-lg font-semibold hover:bg-emerald-800 transition-all shadow-lg press"
                >
                  <Home size={18} />
                  Retour à l'accueil
                </button>
              </div>
            </>
          )}

          {status === 'already' && (
            <>
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-yellow-100 dark:bg-yellow-900/30 border-4 border-yellow-500 mb-6">
                <Mail size={44} className="text-yellow-600 dark:text-yellow-400" />
              </div>
              <h1 className="text-3xl font-serif font-bold text-stone-800 dark:text-stone-100 mb-3">
                C'est déjà fait
              </h1>
              <p className="text-stone-600 dark:text-stone-300 mb-8">
                Vous n'êtes plus inscrit à notre newsletter. Rien à faire de plus.
              </p>
              <button
                onClick={() => navigate('home')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-stone-800 dark:bg-stone-700 text-white rounded-lg font-semibold hover:bg-stone-900 dark:hover:bg-stone-600 transition-all press"
              >
                <Home size={18} />
                Retour à l'accueil
              </button>
            </>
          )}

          {(status === 'invalid' || status === 'error') && (
            <>
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-red-100 dark:bg-red-900/30 border-4 border-red-500 mb-6">
                <AlertCircle size={44} className="text-red-600 dark:text-red-400" />
              </div>
              <h1 className="text-3xl font-serif font-bold text-red-900 dark:text-red-300 mb-3">
                {status === 'invalid' ? 'Lien invalide' : 'Erreur technique'}
              </h1>
              <p className="text-stone-600 dark:text-stone-300 mb-8 leading-relaxed">
                {status === 'invalid'
                  ? "Le lien est mal formé. Vérifiez que vous avez bien cliqué depuis l'email sans l'avoir modifié."
                  : 'Un problème est survenu. Réessayez dans quelques instants, ou contactez-nous si le problème persiste.'}
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  onClick={() => navigate('home')}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-900 text-white rounded-lg font-semibold hover:bg-emerald-800 transition-all press"
                >
                  <Home size={18} />
                  Accueil
                </button>
                <button
                  onClick={() => navigate('contact')}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-600 text-stone-800 dark:text-stone-200 rounded-lg font-semibold hover:border-yellow-600 transition-all press"
                >
                  <Mail size={18} />
                  Nous contacter
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
