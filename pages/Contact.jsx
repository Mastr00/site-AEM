import React, { useState } from 'react';
import { Mail, Instagram, ArrowRight, Send, CheckCircle, XCircle } from 'lucide-react';
import { useLanguage } from '../src/contexts/LanguageContext';
import { haptic, celebrate } from '../src/lib/feedback';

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
  const { t } = useLanguage();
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
      const res = await fetch(FORMSPREE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          name: `${formData.firstName} ${formData.lastName}`.trim(),
          email: formData.email,
          message: formData.message,
          _subject: `[Site AEM] Message de ${formData.firstName} ${formData.lastName}`,
        }),
      });
      if (!res.ok) throw new Error('Formspree responded with ' + res.status);
      celebrate(); // haptic success + confetti 🎉
      setStatus('success');
      setFormData({ firstName: '', lastName: '', email: '', message: '' });
      setTimeout(() => setStatus('idle'), 5000);
    } catch (err) {
      console.error('[Contact] Formspree error:', err);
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
      <div className="container mx-auto px-4 py-12">
        <div className="grid md:grid-cols-2 gap-12 max-w-6xl mx-auto">

          {/* Contact Info Colonne Gauche */}
          <div className="space-y-8 animate-slide-up">
            <div>
              <h1 className="text-4xl font-serif font-bold text-emerald-900 mb-4">{t('contact.title')}</h1>
              <p className="text-stone-600">
                {t('contact.subtitle')}
              </p>
            </div>

            <div className="space-y-6">
              <div className="flex items-start gap-4 group cursor-pointer">
                <div className="bg-yellow-100 p-3 rounded-lg text-yellow-700 group-hover:bg-yellow-600 group-hover:text-white transition-colors">
                  <Mail size={24} />
                </div>
                <div>
                  <h3 className="font-bold text-stone-800">{t('contact.email')}</h3>
                  <a href="mailto:aem.nice.contact@gmail.com" className="text-stone-600 hover:text-emerald-900 transition-colors">aem.nice.contact@gmail.com</a>
                </div>
              </div>
            </div>

            {/* Social Proof Box */}
            <div className="gradient-moroccan text-white p-8 rounded-2xl relative overflow-hidden shadow-xl animate-glow-pulse">
              <div className="relative z-10">
                <h3 className="text-xl font-serif font-bold mb-2 text-dore">{t('contact.socialTitle')}</h3>
                <p className="text-white/90 text-sm mb-6">{t('contact.socialDesc')}</p>
                <a href="https://www.instagram.com/aem_paca?igsh=MXN1cXJxNHRoajNqaQ==" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-yellow-300 font-bold hover:text-yellow-200 transition-colors animated-underline">
                  @aem_paca <ArrowRight size={16} />
                </a>
              </div>
              <div className="absolute -right-5 -bottom-5 text-white/20 rotate-12">
                <Instagram size={120} />
              </div>
            </div>
          </div>

          {/* Formulaire Colonne Droite */}
          <div className="glass-card p-8 md:p-10 rounded-3xl shadow-xl animate-slide-up" style={{ animationDelay: '0.2s' }}>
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
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-900/20 focus:border-emerald-900 transition-all"
                  placeholder={t('contact.form.placeholderMessage')}
                />
              </div>

              <button
                type="submit"
                disabled={status === 'sending'}
                className="w-full py-4 bg-red-700 hover:bg-red-800 text-white font-bold rounded-lg shadow-lg shadow-red-700/20 hover:shadow-red-700/40 transition-all transform active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {status === 'sending' ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    {t('contact.form.sending')}
                  </>
                ) : (
                  <>
                    <Send size={20} />
                    {t('contact.form.send')}
                  </>
                )}
              </button>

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
