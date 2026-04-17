import React, { useState } from 'react';
import { Mail, Send, ChevronDown, CheckCircle } from 'lucide-react';
import { useLanguage } from '../../src/contexts/LanguageContext';

export default function Newsletter() {
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    // TODO: hook real newsletter service (Mailchimp / Brevo / EmailJS)
    setSent(true);
    setEmail('');
    setTimeout(() => setSent(false), 4000);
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
        {sent ? (
          <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-900/30 px-3 py-2 rounded-lg">
            <CheckCircle size={14} />
            {t('footer.newsletterSuccess')}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@exemple.com"
              className="flex-1 px-3 py-2 text-xs bg-stone-800 border border-stone-700 rounded-lg text-stone-200 focus:outline-none focus:border-yellow-600"
            />
            <button
              type="submit"
              className="px-3 py-2 bg-yellow-600 hover:bg-yellow-500 text-stone-900 rounded-lg press transition-colors"
              aria-label={t('footer.newsletterSend')}
            >
              <Send size={14} />
            </button>
          </form>
        )}
      </div>
    </details>
  );
}
