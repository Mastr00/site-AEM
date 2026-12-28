import React, { useState } from 'react';
import { Mail, Send, ChevronDown, CheckCircle, AlertCircle, Loader2, Inbox } from 'lucide-react';
import { useLanguage } from '../../src/contexts/LanguageContext';
import { supabase } from '../../src/lib/supabase';
import PrivacyNote from './PrivacyNote';
import { haptic } from '../../src/lib/feedback';

export default function Newsletter() {
  const { t, language } = useLanguage();
  const [email, setEmail] = useState('');
  // idle | sending | pending_confirm | already | error
  // pending_confirm = inscrit en base, email de confirmation envoyé
  const [status, setStatus] = useState('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setStatus('error');
      setErrorMsg(t('footer.newsletterInvalidEmail'));
      return;
    }

    setStatus('sending');
    setErrorMsg('');

    // Appel de l'Edge Function `newsletter-subscribe` (proxy anti-spam).
    // Depuis la migration 006, l'INSERT direct avec la clé anon est refusé :
    // tout passe par cette fonction qui applique rate limit + validation +
    // chaînage sur `newsletter-confirm-send`.
    const { data, error } = await supabase.functions.invoke('newsletter-subscribe', {
      body: { email: clean, source: 'footer', locale: language },
    });

    // Erreur réseau / fonction down
    if (error) {
      console.error('[Newsletter] edge function error:', error);
      haptic('error');
      setStatus('error');
      setErrorMsg(t('footer.newsletterError'));
      return;
    }

    // Erreur métier (rate limit, email invalide, etc.)
    if (data?.error) {
      haptic('error');
      setStatus('error');
      if (data.error === 'rate_limit_exceeded') {
        setErrorMsg(t('footer.newsletterError'));
      } else if (data.error === 'invalid_email') {
        setErrorMsg(t('footer.newsletterInvalidEmail'));
      } else {
        setErrorMsg(t('footer.newsletterError'));
      }
      return;
    }

    // Déjà inscrit
    if (data?.already) {
      haptic('select');
      setStatus('already');
      setEmail('');
      setTimeout(() => setStatus('idle'), 5000);
      return;
    }

    // Succès → l'Edge Function a déjà déclenché l'email de confirmation
    haptic('success');
    setStatus('pending_confirm');
    setEmail('');
    setTimeout(() => setStatus('idle'), 8000); // message un peu plus long à lire
  };

  return (
    <details className="group border-t border-stone-800 pt-6 mt-6">
      <summary className="cursor-pointer flex items-center justify-between text-sm text-stone-400 hover:text-yellow-500 transition-colors list-none [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2">
          <Mail size={14} />
          {t('footer.newsletterTitle')}
        </span>
        <ChevronDown size={14} className="transition-transform group-open:rotate-180" />
      </summary>
      <div className="mt-4 animate-fade-in">
        <p className="text-xs text-stone-500 mb-3">{t('footer.newsletterDesc')}</p>

        {status === 'pending_confirm' && (
          <div className="flex items-start gap-2 text-xs text-emerald-300 bg-emerald-900/30 border border-emerald-800/50 px-3 py-2.5 rounded-lg">
            <Inbox size={14} className="mt-0.5 flex-shrink-0" />
            <span>{t('footer.newsletterPendingConfirm')}</span>
          </div>
        )}

        {status === 'already' && (
          <div className="flex items-center gap-2 text-xs text-yellow-400 bg-yellow-900/30 px-3 py-2 rounded-lg">
            <CheckCircle size={14} />
            {t('footer.newsletterAlready')}
          </div>
        )}

        {status !== 'pending_confirm' && status !== 'already' && (
          <>
            <form onSubmit={handleSubmit} className="flex gap-2">
              <input
                type="email"
                required
                disabled={status === 'sending'}
                value={email}
                onChange={(e) => { setEmail(e.target.value); if (status === 'error') setStatus('idle'); }}
                placeholder="email@exemple.com"
                className="flex-1 px-3 py-2 text-xs bg-stone-800 border border-stone-700 rounded-lg text-stone-200 focus:outline-none focus:border-yellow-600 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={status === 'sending'}
                className="px-3 py-2 bg-yellow-600 hover:bg-yellow-500 text-stone-900 rounded-lg press transition-colors disabled:opacity-50"
                aria-label={t('footer.newsletterSend')}
              >
                {status === 'sending' ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              </button>
            </form>
            <PrivacyNote text={t('footer.newsletterPrivacy')} className="mt-3 text-stone-400" />
            {status === 'error' && errorMsg && (
              <div className="mt-2 flex items-start gap-1.5 text-xs text-red-400">
                <AlertCircle size={12} className="mt-0.5 flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
          </>
        )}
      </div>
    </details>
  );
}
