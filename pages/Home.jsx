import React from 'react';
import Affiliations from '../components/ui/Affiliations';
import FeatureCard from '../components/ui/FeatureCard';
import { DoorIcon, LinkIcon, StarIcon } from '../components/ui/GeoIcons';
import NextEvent from '../components/ui/NextEvent';
import { useLanguage } from '../src/contexts/LanguageContext';

export default function Home({ navigate }) {
  const { t } = useLanguage();

  const openJoin = () => navigate('join');

  return (
    <div className="animate-fade-in">
      {/* Hero */}
      <section className="container mx-auto px-4 sm:px-6 md:px-8 py-12 md:py-20 grid md:grid-cols-2 gap-12 lg:gap-20 items-center">
        <div className="text-start">
          <p className="text-red-700 dark:text-red-400 font-medium mb-5">{t('hero.badge')}</p>

          <h1 className="text-4xl sm:text-5xl lg:text-7xl font-serif font-bold leading-[1.1] text-emerald-900 mb-6">
            <span className="block">{t('hero.title1')}</span>
            <span className="block">{t('hero.title2')}</span>
            <span className="block text-red-700 dark:text-red-400">{t('hero.title3')}</span>
          </h1>

          <p className="text-lg md:text-xl text-stone-600 dark:text-stone-300 max-w-lg leading-relaxed mb-8">
            {t('hero.description')}
          </p>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={openJoin}
              className="px-7 py-3.5 bg-emerald-900 text-white rounded-md font-semibold hover:bg-emerald-800 transition-colors"
            >
              {t('hero.cta')}
            </button>
            <button
              onClick={() => navigate('about')}
              className="px-7 py-3.5 bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-600 text-stone-700 dark:text-stone-200 rounded-md font-semibold hover:border-emerald-900 dark:hover:border-yellow-400 transition-colors"
            >
              {t('hero.learnMore')}
            </button>
          </div>
        </div>

        {/* Photo posée sur un pan de zellige */}
        <div className="relative bg-emerald-900 pt-12 ps-12 md:pt-16 md:ps-16">
          <div className="absolute inset-0 zellige zellige-frame text-dore opacity-70" />
          <img
            src="/hero-group.jpeg"
            alt="Membres de l'AEM Nice-PACA avec le drapeau marocain"
            className="relative w-full h-[336px] md:h-[448px] object-cover object-[50%_55%]"
          />
        </div>
      </section>

      <NextEvent navigate={navigate} />

      {/* Features */}
      <section id="features" className="py-16 md:py-24">
        <div className="container mx-auto px-4 sm:px-6 md:px-8">
          <div className="max-w-2xl mb-14">
            <h2 className="text-3xl md:text-4xl font-serif font-bold text-emerald-900 mb-4">{t('features.title')}</h2>
            <p className="text-lg text-stone-600 dark:text-stone-300">{t('features.subtitle')}</p>
          </div>

          <div className="border-b border-stone-300 dark:border-stone-700">
            <FeatureCard icon={<DoorIcon />} title={t('features.support.title')} desc={t('features.support.desc')} />
            <FeatureCard icon={<LinkIcon />} title={t('features.integration.title')} desc={t('features.integration.desc')} />
            <FeatureCard icon={<StarIcon />} title={t('features.culture.title')} desc={t('features.culture.desc')} />
          </div>
        </div>
      </section>

      <Affiliations className="container mx-auto px-4 sm:px-6 md:px-8 pb-16 md:pb-24" />

      {/* CTA */}
      <section className="py-16 md:py-24 bg-emerald-900 text-white relative overflow-hidden">
        <div className="absolute inset-0 zellige text-dore opacity-10" />
        <div className="container mx-auto px-4 sm:px-6 md:px-8 relative">
          <div className="max-w-2xl">
            <h2 className="text-3xl md:text-5xl font-serif font-bold mb-5 text-white">{t('cta.title')}</h2>
            <p className="text-lg mb-8 text-white/90">{t('cta.description')}</p>
            <button
              onClick={openJoin}
              className="px-7 py-3.5 bg-dore text-emerald-950 font-semibold rounded-md hover:bg-yellow-400 transition-colors"
            >
              {t('cta.button')}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
