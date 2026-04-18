import React, { useState } from 'react';
import { Mail, Send, ChevronDown, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { useLanguage } from '../../src/contexts/LanguageContext';
import { supabase } from '../../src/lib/supabase';

export default function Newsletter() {
  const { t, language } = useLanguage();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle'); // idle | sending | sent | already | error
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

    const { error } = await supabase
      .from('newsletter_subscribers')
      .insert({ email: clean, source: 'footer', locale: language });

    if (error) {
      // Unique constraint violation → already subscribed (still a "nice" outcome)
      if (error.code === '23505') {
        setStatus('already');
        setEmail('');
        setTimeout(() => setStatus('idle'), 4000);
        return;
      }
      console.error('[Newsletter] insert error:', error);
      setStatus('error');
      setErrorMsg(error.message || t('footer.newsletterError'));
      return;
    }

    setStatus('sent');
    setEmail('');
    setTimeout(() => setStatus('idle'), 4000);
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

        {status === 'sent' && (
          <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-900/30 px-3 py-2 rounded-lg">
            <CheckCircle size={14} />
            {t('footer.newsletterSuccess')}
          </div>
        )}

        {status === 'already' && (
          <div className="flex items-center gap-2 text-xs text-yellow-400 bg-yellow-900/30 px-3 py-2 rounded-lg">
            <CheckCircle size={14} />
            {t('footer.newsletterAlready')}
          </div>
        )}

        {status !== 'sent' && status !== 'already' && (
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
