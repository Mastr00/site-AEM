import React from 'react';
import { FileText, Building2, Server, Shield, Cookie, Copyright, User } from 'lucide-react';
import { useLanguage } from '../src/contexts/LanguageContext';

function InfoRow({ label, value, mono = false }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 py-3 border-b border-stone-100 last:border-0">
      <span className="text-sm font-semibold text-stone-500 sm:w-48 flex-shrink-0">{label}</span>
      <span className={`text-stone-800 ${mono ? 'font-mono tracking-wide' : ''}`}>{value}</span>
    </div>
  );
}

function Section({ icon, title, children }) {
  return (
    <section className="glass-card p-6 md:p-8 rounded-2xl border border-stone-200 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center gap-3 mb-5">
        <div className="bg-emerald-900 text-yellow-500 p-2.5 rounded-lg">
          {icon}
        </div>
        <h2 className="text-xl md:text-2xl font-serif font-bold text-emerald-900">{title}</h2>
      </div>
      <div className="text-stone-700 leading-relaxed">{children}</div>
    </section>
  );
}

export default function Legal() {
  const { t } = useLanguage();

  return (
    <div className="pt-10 min-h-screen animate-fade-in bg-gradient-to-b from-stone-50 to-white">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">

          {/* Header */}
          <div className="text-center mb-12 animate-slide-down">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-red-700/10 border border-red-700/20 text-red-700 text-xs font-bold uppercase tracking-widest mb-4">
              <FileText size={14} />
              <span>République Française</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-serif font-bold text-emerald-900 mb-3">{t('legal.title')}</h1>
            <p className="text-stone-600 max-w-2xl mx-auto">{t('legal.subtitle')}</p>
          </div>

          <div className="space-y-6 stagger-children">

            {/* Editor */}
            <Section icon={<Building2 size={22} />} title={t('legal.editorTitle')}>
              <p className="mb-4">{t('legal.editorDesc')}</p>
              <div className="bg-stone-50 rounded-xl p-4 md:p-6 border border-stone-200">
                <InfoRow label={t('footer.officialName')} value="ASSOCIATION DES ETUDIANTS MAROCAINS NICE - PACA" />
                <InfoRow label={t('legal.legalForm')} value={t('legal.legalFormValue')} />
                <InfoRow label={t('legal.declarationDate')} value={t('legal.declarationDateValue')} />
                <InfoRow label={t('legal.headOffice')} value={t('legal.headOfficeValue')} />
                <InfoRow label={t('legal.sirenLabel')} value="103 637 872" mono />
                <InfoRow label={t('legal.siretLabel')} value="103 637 872 00013" mono />
                <InfoRow label={t('legal.rnaLabel')} value="W062020853" mono />
                <InfoRow label={t('legal.apeLabel')} value={t('legal.apeValue')} />
              </div>
            </Section>

            {/* Director */}
            <Section icon={<User size={22} />} title={t('legal.directorTitle')}>
              <p>{t('legal.directorDesc')}</p>
            </Section>

            {/* Hosting */}
            <Section icon={<Server size={22} />} title={t('legal.hostingTitle')}>
              <p className="mb-2">{t('legal.hostingDesc')}</p>
              <p className="text-sm text-stone-500 italic">{t('legal.hostingValue')}</p>
            </Section>

            {/* GDPR */}
            <Section icon={<Shield size={22} />} title={t('legal.dataTitle')}>
              <p>{t('legal.dataDesc')}</p>
            </Section>

            {/* Cookies */}
            <Section icon={<Cookie size={22} />} title={t('legal.cookiesTitle')}>
              <p>{t('legal.cookiesDesc')}</p>
            </Section>

            {/* IP */}
            <Section icon={<Copyright size={22} />} title={t('legal.ipTitle')}>
              <p>{t('legal.ipDesc')}</p>
            </Section>

          </div>
        </div>
      </div>
    </div>
  );
}
