import React, { useEffect, useState } from 'react';
import PageHeader from '../components/ui/PageHeader';
import { useLanguage } from '../src/contexts/LanguageContext';
import { CONTACT_EMAIL, isAudienceOn, setAudience } from '../src/lib/privacy';

// À compléter par le bureau : la loi demande le nom du directeur de la
// publication et un numéro de téléphone. Vides, ils ne s'affichent pas.
const DIRECTOR_NAME = '';
const PHONE = '';

const linkCls = 'font-semibold text-emerald-900 dark:text-yellow-400 underline underline-offset-4 decoration-dore';

function InfoRow({ label, value, mono = false }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 py-3 border-b border-stone-200 dark:border-stone-700 first:pt-0 last:border-0">
      <span className="text-sm font-semibold text-stone-500 dark:text-stone-400 sm:w-48 flex-shrink-0">{label}</span>
      <span className={`text-stone-800 dark:text-stone-100 ${mono ? 'tabular-nums' : ''}`}>{value}</span>
    </div>
  );
}

function Section({ title, id, children }) {
  return (
    <section id={id} className="scroll-mt-20 grid md:grid-cols-[1fr_2fr] gap-x-12 gap-y-4 py-10 border-t border-stone-300 dark:border-stone-700">
      <h2 className="text-2xl font-serif font-bold text-emerald-900">{title}</h2>
      <div className="min-w-0 text-stone-700 dark:text-stone-200 leading-relaxed">{children}</div>
    </section>
  );
}

const Mail = () => <a href={`mailto:${CONTACT_EMAIL}`} className={linkCls} dir="ltr">{CONTACT_EMAIL}</a>;

function AudienceChoice() {
  const { t } = useLanguage();
  const [on, setOn] = useState(isAudienceOn);
  const toggle = () => { setAudience(!on); setOn(!on); };
  return (
    <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
      <p role="status">{t(on ? 'legal.audienceOn' : 'legal.audienceOff')}</p>
      <button type="button" onClick={toggle} className="px-4 py-2.5 rounded-md border border-emerald-900 dark:border-yellow-400 text-emerald-900 dark:text-yellow-400 text-sm font-semibold">
        {t(on ? 'legal.audienceRefuse' : 'legal.audienceAccept')}
      </button>
    </div>
  );
}

export default function Legal() {
  const { t } = useLanguage();

  // La page est rendue après l'arrivée sur /legal#donnees : le navigateur ne défile pas seul.
  useEffect(() => {
    if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, []);

  return (
    <div className="pt-10 min-h-screen animate-fade-in">
      <div className="container mx-auto px-4 md:px-8 py-12">
        <div className="max-w-5xl">
          <PageHeader title={t('legal.title')} subtitle={t('legal.subtitle')} />

          <Section title={t('legal.editorTitle')}>
            <InfoRow label={t('footer.officialName')} value="ASSOCIATION DES ETUDIANTS MAROCAINS NICE - PACA" />
            <InfoRow label={t('legal.legalForm')} value={t('legal.legalFormValue')} />
            <InfoRow label={t('legal.headOffice')} value={t('legal.headOfficeValue')} />
            <InfoRow label={t('contact.email')} value={<Mail />} />
            {PHONE && <InfoRow label={t('legal.phone')} value={<span dir="ltr">{PHONE}</span>} mono />}
            <InfoRow label={t('legal.declarationDate')} value={t('legal.declarationDateValue')} />
            <InfoRow label={t('legal.rnaLabel')} value="W062020853" mono />
            <InfoRow label={t('legal.sirenLabel')} value="103 637 872" mono />
            <InfoRow label={t('legal.siretLabel')} value="103 637 872 00013" mono />
            <InfoRow label={t('legal.apeLabel')} value={t('legal.apeValue')} />
          </Section>

          <Section title={t('legal.directorTitle')}>
            <p>{DIRECTOR_NAME && <><strong>{DIRECTOR_NAME}</strong><br /></>}{t('legal.directorDesc')}</p>
          </Section>

          <Section title={t('legal.hostingTitle')}>
            <p dir="ltr" className="rtl:text-right">
              Vercel Inc.<br />440 N Barranca Avenue #4133, Covina, CA 91723, USA<br />
              <a href="https://vercel.com" target="_blank" rel="noopener noreferrer" className={linkCls}>vercel.com</a>, privacy@vercel.com
            </p>
            <p className="mt-3">{t('legal.hostingDb')}</p>
          </Section>

          <Section id="donnees" title={t('legal.dataTitle')}>
            <p>{t('legal.dataIntro')} <Mail /></p>
            <dl className="mt-6">
              {t('legal.uses').map((use) => (
                <div key={use.title} className="py-5 border-t border-stone-200 dark:border-stone-700">
                  <dt className="font-bold text-stone-900 dark:text-stone-100">{use.title}</dt>
                  <dd className="mt-1">{use.data}</dd>
                  <dd className="mt-1">{use.why}</dd>
                  <dd className="mt-1"><strong>{t('legal.keptLabel')}</strong> {use.kept}</dd>
                </div>
              ))}
            </dl>
          </Section>

          <Section title={t('legal.sharedTitle')}>
            <p>{t('legal.sharedDesc')}</p>
            <ul className="mt-4 space-y-2">
              {t('legal.providers').map(({ name, role }) => <li key={name}><strong>{name}</strong> : {role}</li>)}
            </ul>
            <p className="mt-4">{t('legal.transferDesc')}</p>
            <p className="mt-4">{t('legal.outsideDesc')}</p>
          </Section>

          <Section title={t('legal.rightsTitle')}>
            <p>{t('legal.rightsDesc')}</p>
            <p className="mt-3">{t('legal.rightsHow')} <Mail /></p>
            <p className="mt-3">
              {t('legal.cnilDesc')}{' '}
              <a href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noopener noreferrer" className={linkCls}>cnil.fr</a>
            </p>
          </Section>

          <Section id="cookies" title={t('legal.cookiesTitle')}>
            <p>{t('legal.cookiesDesc')}</p>
            <ul className="mt-4 space-y-2 list-disc ps-5">
              {t('legal.stored').map((item) => <li key={item}>{item}</li>)}
            </ul>
            <p className="mt-4">{t('legal.audienceDesc')}</p>
            <AudienceChoice />
          </Section>

          <Section title={t('legal.photosTitle')}>
            <p>{t('legal.photosDesc')} <Mail /></p>
          </Section>

          <Section title={t('legal.ipTitle')}>
            <p>{t('legal.ipDesc')}</p>
          </Section>

          <p className="pt-8 border-t border-stone-300 dark:border-stone-700 text-sm text-stone-600 dark:text-stone-400">{t('legal.updated')}</p>
        </div>
      </div>
    </div>
  );
}
