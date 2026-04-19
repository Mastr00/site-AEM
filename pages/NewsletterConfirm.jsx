import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, Loader2, Mail, Home } from 'lucide-react';
import { supabase } from '../src/lib/supabase';
import { useLanguage } from '../src/contexts/LanguageContext';
import { celebrate, haptic } from '../src/lib/feedback';

/**
 * Page /newsletter/confirm?token=<uuid>
 *
 * Appelée quand l'utilisateur clique sur le lien de confirmation reçu
 * par email. Lit le `?token=` dans l'URL, appelle l'Edge Function
 * `newsletter-confirm`, puis affiche un état clair (succès / erreur).
 *
 * Idempotent : cliquer plusieurs fois = même résultat, pas d'erreur.
 */
export default function NewsletterConfirm({ navigate }) {
  const { t } = useLanguage();
  const [status, setStatus] = useState('pending'); // pending | ok | already | invalid | notfound | error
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
        const { data, error } = await supabase.functions.invoke('newsletter-confirm', {
          body: { token },
        });

        if (cancelled) return;

        if (error) {
          // Supabase functions.invoke lève en erreur sur tout status != 2xx
          // On essaie de récupérer le message du body
          const code = error.context?.status;
          if (code === 404) setStatus('notfound');
          else if (code === 400) setStatus('invalid');
          else setStatus('error');
          haptic('error');
          return;
        }

        if (data?.ok) {
          setEmail(data.email || '');
          if (data.alreadyConfirmed) {
            setStatus('already');
          } else {
            setStatus('ok');
            celebrate({ count: 140, duration: 3000 });
          }
          return;
        }
        setStatus('error');
        haptic('error');
      } catch (err) {
        console.error('[NewsletterConfirm] failed:', err);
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
                Confirmation en cours…
              </h1>
              <p className="text-stone-600 dark:text-stone-400">
                On vérifie votre lien, deux secondes.
              </p>
            </>
          )}

          {status === 'ok' && (
            <>
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-emerald-100 dark:bg-emerald-900/30 border-4 border-emerald-500 mb-6 animate-scale-in">
                <CheckCircle2 size={44} className="text-emerald-600 dark:text-emerald-400" />
              </div>
              <h1 className="text-3xl md:text-4xl font-serif font-bold text-emerald-900 dark:text-yellow-400 mb-3">
                Inscription confirmée ! 🎉
              </h1>
              <p className="text-stone-600 dark:text-stone-300 mb-8 leading-relaxed">
                {email ? <><span className="font-semibold text-stone-800 dark:text-stone-100">{email}</span><br/></> : null}
                Vous recevrez désormais nos actualités et annonces d'événements. Merci de rejoindre la communauté AEM Nice-PACA.
              </p>
              <button
                onClick={() => navigate('home')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-900 text-white rounded-lg font-semibold hover:bg-emerald-800 transition-all shadow-lg press"
              >
                <Home size={18} />
                Retour à l'accueil
              </button>
            </>
          )}

          {status === 'already' && (
            <>
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-yellow-100 dark:bg-yellow-900/30 border-4 border-yellow-500 mb-6">
                <Mail size={44} className="text-yellow-600 dark:text-yellow-400" />
              </div>
              <h1 className="text-3xl font-serif font-bold text-stone-800 dark:text-stone-100 mb-3">
                C'est déjà fait !
              </h1>
              <p className="text-stone-600 dark:text-stone-300 mb-8">
                Votre inscription à la newsletter est déjà confirmée. Vous n'avez rien à faire de plus.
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

          {(status === 'invalid' || status === 'notfound' || status === 'error') && (
            <>
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-red-100 dark:bg-red-900/30 border-4 border-red-500 mb-6">
                <AlertCircle size={44} className="text-red-600 dark:text-red-400" />
              </div>
              <h1 className="text-3xl font-serif font-bold text-red-900 dark:text-red-300 mb-3">
                {status === 'notfound' ? 'Lien expiré ou invalide' : 'Erreur de confirmation'}
              </h1>
              <p className="text-stone-600 dark:text-stone-300 mb-8 leading-relaxed">
                {status === 'notfound'
                  ? "Ce lien n'est plus valide — peut-être a-t-il expiré, ou déjà été utilisé avec une autre adresse. Essayez de vous réinscrire depuis la page d'accueil."
                  : status === 'invalid'
                  ? 'Le lien est mal formé. Vérifiez que vous avez bien cliqué depuis l\'email de confirmation sans l\'avoir modifié.'
                  : 'Un problème technique est survenu. Réessayez dans quelques instants, ou contactez-nous si le problème persiste.'}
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
