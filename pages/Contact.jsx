import React, { useRef, useState } from 'react';
import { CheckCircle, XCircle } from 'lucide-react';
import PrivacyNote from '../components/ui/PrivacyNote';
import PageHeader from '../components/ui/PageHeader';
import { useLanguage } from '../src/contexts/LanguageContext';
import { submitPublicForm } from '../src/lib/publicForms';
import { haptic } from '../src/lib/feedback';

/**
 * Contact form endpoint (Formspree).
 *
 * The form ID is safe to ship in the frontend — it's how Formspree
 * integrations work (the endpoint URL is always public). Abuse
 * protection is handled by Formspree's rate limiting, built-in
 * spam filter, and the optional "Allowed domains" setting in the
 * Formspree dashboard.
 *
 * Override via VITE_FORMSPREE_ID if you ever migrate to a different form.
 */
const FORMSPREE_ID = import.meta.env.VITE_FORMSPREE_ID || 'mvzdrgpv';
const FORMSPREE_URL = FORMSPREE_ID ? `https://formspree.io/f/${FORMSPREE_ID}` : null;

export default function Contact() {
  const { t, language } = useLanguage();
  const mountedAt = useRef(Date.now());
  const [website, setWebsite] = useState(''); // champ leurre
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    message: ''
  });
  const [status, setStatus] = useState('idle'); // idle, sending, success, error

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Fallback: if the backend hasn't been configured, open the user's
    // mail client with the message pre-filled so nothing is silently lost.
    if (!FORMSPREE_URL) {
      const subject = encodeURIComponent('Contact via site AEM Nice-PACA');
      const body = encodeURIComponent(
        `Nom : ${formData.firstName} ${formData.lastName}\n` +
        `Email : ${formData.email}\n\n` +
        `${formData.message}`
      );
      window.location.href = `mailto:aem.nice.contact@gmail.com?subject=${subject}&body=${body}`;
      return;
    }

    setStatus('sending');
    try {
      // Deux envois : Formspree prévient le bureau par email, l'Edge Function
      // garde le message dans l'espace admin. Un seul suffit pour que rien ne
      // soit perdu.
      const byEmail = fetch(FORMSPREE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          name: `${formData.firstName} ${formData.lastName}`.trim(),
          email: formData.email,
          message: formData.message,
          _subject: `[Site AEM] Message de ${formData.firstName} ${formData.lastName}`,
          _gotcha: website,
        }),
      }).then((res) => { if (!res.ok) throw new Error('Formspree responded with ' + res.status); });
      const toAdmin = submitPublicForm('contact-submit', {
        first_name: formData.firstName.trim(), last_name: formData.lastName.trim(),
        email: formData.email.trim(), message: formData.message.trim(), website, locale: language,
      }, mountedAt.current).then((err) => { if (err) throw new Error('contact-submit: ' + err); });

      const results = await Promise.allSettled([byEmail, toAdmin]);
      results.filter((r) => r.status === 'rejected').forEach((r) => console.warn('[Contact]', r.reason));
      if (results.every((r) => r.status === 'rejected')) throw new Error('both channels failed');
      haptic('success');
      setStatus('success');
      setFormData({ firstName: '', lastName: '', email: '', message: '' });
      setTimeout(() => setStatus('idle'), 5000);
    } catch (err) {
      console.error('[Contact]', err);
      haptic('error');
      setStatus('error');
      setTimeout(() => setStatus('idle'), 5000);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="pt-10 min-h-screen animate-fade-in">
      <div className="container mx-auto px-4 md:px-8 py-12">
        <div className="grid md:grid-cols-2 gap-12">

          {/* Contact Info Colonne Gauche */}
          <div className="space-y-8">
            <PageHeader title={t('contact.title')} subtitle={t('contact.subtitle')} />

            <div>
              <h2 className="text-xl font-bold text-emerald-900">{t('contact.email')}</h2>
              <a href="mailto:aem.nice.contact@gmail.com" className="text-lg text-stone-700 dark:text-stone-300 underline underline-offset-4 decoration-dore hover:text-emerald-900">aem.nice.contact@gmail.com</a>
            </div>

            <div className="bg-emerald-900 text-white p-8 relative overflow-hidden">
              <div className="absolute inset-0 zellige text-dore opacity-10" />
              <div className="relative">
                <h2 className="text-xl font-serif font-bold mb-2 text-white">{t('contact.socialTitle')}</h2>
                <p className="text-white/90 text-sm mb-5">{t('contact.socialDesc')}</p>
                <a href="https://www.instagram.com/aem_paca?igsh=MXN1cXJxNHRoajNqaQ==" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-yellow-400 font-semibold hover:underline underline-offset-4">
                  @aem_paca
                </a>
              </div>
            </div>
          </div>

          {/* Formulaire Colonne Droite */}
          <div className="bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-lg p-6 md:p-10">
            <form className="space-y-6" onSubmit={handleSubmit}>
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-stone-700">{t('contact.form.firstName')}</label>
                  <input
                    required
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-900/20 focus:border-emerald-900 transition-all"
                    placeholder="Yassine"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-stone-700">{t('contact.form.lastName')}</label>
                  <input
                    required
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-900/20 focus:border-emerald-900 transition-all"
                    placeholder="Benali"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-stone-700">{t('contact.form.email')}</label>
                <input
                  required
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-900/20 focus:border-emerald-900 transition-all"
                  placeholder="exemple@email.com"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-stone-700">{t('contact.form.message')}</label>
                <textarea
                  required
                  rows="4"
                  maxLength={5000}
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-900/20 focus:border-emerald-900 transition-all"
                  placeholder={t('contact.form.placeholderMessage')}
                />
              </div>

              <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={website} onChange={(e) => setWebsite(e.target.value)} className="hidden" />

              <button
                type="submit"
                disabled={status === 'sending'}
                className="w-full py-4 bg-red-700 hover:bg-red-800 text-white font-bold rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {status === 'sending' ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    {t('contact.form.sending')}
                  </>
                ) : (
                  t('contact.form.send')
                )}
              </button>

              <PrivacyNote text={t('contact.form.privacy')} />

              {/* Success/Error Messages */}
              {status === 'success' && (
                <div className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-900 animate-slide-down">
                  <CheckCircle size={24} className="flex-shrink-0" />
                  <p className="text-sm font-medium">{t('contact.form.success')}</p>
                </div>
              )}

              {status === 'error' && (
                <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-lg text-red-900 animate-slide-down">
                  <XCircle size={24} className="flex-shrink-0" />
                  <p className="text-sm font-medium">{t('contact.form.error')}</p>
                </div>
              )}
            </form>
          </div>

        </div>
      </div>
    </div>
  );
}
