import React from 'react';
import { useLanguage } from '../src/contexts/LanguageContext';
import { Khatam } from '../components/ui/GeoIcons';
import PageHeader from '../components/ui/PageHeader';
import ZelligeDivider from '../components/ui/ZelligeDivider';
import Affiliations from '../components/ui/Affiliations';
import FAQ from '../components/ui/FAQ';

export default function About() {
  const { t } = useLanguage();

  const timeline = [1, 2, 3, 4].map((n) => ({
    year: t(`about.timeline.item${n}Year`),
    event: t(`about.timeline.item${n}`),
  }));

  return (
    <div className="pt-10 min-h-screen animate-fade-in">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          <PageHeader title={t('about.title')} />

          {/* Le logo entier, sur un pan de zellige */}
          <div className="mb-12 h-72 flex items-center justify-between bg-creme">
            <div className="hidden sm:block w-24 md:w-48 h-full bg-emerald-900"><div className="h-full zellige text-dore opacity-70" /></div>
            <img
              src="/logo-full.png"
              alt="Association des Étudiants Marocains Nice-PACA"
              width="1060"
              height="900"
              className="h-60 w-auto mx-auto"
            />
            <div className="hidden sm:block w-24 md:w-48 h-full bg-emerald-900"><div className="h-full zellige text-dore opacity-70" /></div>
          </div>

          <div className="space-y-8 text-lg text-stone-700 dark:text-stone-300 leading-relaxed mb-16">
            <p>
              {t('about.intro1')}
            </p>
            <p>
              {t('about.intro2')}
            </p>

            <div className="grid md:grid-cols-2 gap-12 pt-6">
              <div>
                <h2 className="text-2xl font-bold text-emerald-900 mb-2">{t('about.vision.title')}</h2>
                <p className="text-base">{t('about.vision.desc')}</p>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-emerald-900 mb-2">{t('about.values.title')}</h2>
                <p className="text-base">{t('about.values.desc')}</p>
              </div>
            </div>
          </div>

          <Affiliations className="mb-16" />

          <ZelligeDivider />

          {/* Parcours */}
          <h2 className="text-3xl font-serif font-bold text-emerald-900 mb-8">{t('about.timelineTitle')}</h2>
          <ol className="relative mb-16 space-y-8">
            <div className="absolute start-[9px] top-3 bottom-3 w-px bg-stone-300 dark:bg-stone-600" aria-hidden="true" />
            {timeline.map((item) => (
              <li key={item.year} className="relative ps-10">
                <Khatam size={19} className="absolute start-0 top-1 text-dore" />
                <p className="font-semibold text-red-700 dark:text-red-400">{item.year}</p>
                <p className="text-lg text-stone-700 dark:text-stone-200">{item.event}</p>
              </li>
            ))}
          </ol>

          {/* FAQ — discreet, collapsed by default */}
          <FAQ />
        </div>
      </div>
    </div>
  );
}
