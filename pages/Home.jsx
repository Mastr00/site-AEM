import React from 'react';
import { ArrowRight, Users, Heart, Calendar, Globe, GraduationCap } from 'lucide-react';
import FeatureCard from '../components/ui/FeatureCard';
import ZelligeDivider from '../components/ui/ZelligeDivider';
import { useLanguage } from '../src/contexts/LanguageContext';
import { useScrollReveal } from '../src/hooks/useScrollReveal';

export default function Home({ navigate }) {
  const { t } = useLanguage();
  useScrollReveal();

  const openJoin = () =>
    window.open('https://docs.google.com/forms/d/e/1FAIpQLScdTRFW0oBNmDEaZOEh8J2pvjY1rArNNeHYDXfzxeH8geGRaw/viewform?usp=publish-editor', '_blank');

  return (
    <div className="animate-fade-in">
      {/* Hero */}
      <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-stone-100 dark:bg-stone-900">
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-emerald-900/5 dark:bg-emerald-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4"></div>
          <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-red-700/5 dark:bg-red-500/5 rounded-full blur-3xl translate-y-1/3 -translate-x-1/4"></div>
          <div className="absolute inset-0 zellige-pattern-css"></div>
        </div>

        <div className="container mx-auto px-4 sm:px-6 md:px-8 relative z-10 grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-center">

          <div className="text-center md:text-left space-y-6 animate-slide-up">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-yellow-600/10 border border-yellow-600/30 text-yellow-700 dark:text-yellow-400 text-xs font-bold uppercase tracking-widest mb-2">
              <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse"></span>
              {t('hero.badge')}
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-7xl font-serif font-bold leading-tight md:leading-[1.1]">
              <span className="text-emerald-900 block">{t('hero.title1')}</span>
              <span className="text-emerald-900 block">{t('hero.title2')}</span>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-700 to-red-500 block">
                {t('hero.title3')}
              </span>
            </h1>

            <p className="text-base sm:text-lg md:text-xl text-stone-600 dark:text-stone-300 max-w-lg mx-auto md:mx-0 leading-relaxed">
              {t('hero.description')}
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center md:justify-start pt-4">
              <button
                onClick={openJoin}
                className="px-8 py-4 bg-emerald-900 text-white rounded-lg font-semibold hover:bg-emerald-800 transition-all shadow-xl shadow-emerald-900/20 hover:scale-105 flex items-center justify-center gap-2 press"
              >
                {t('hero.cta')} <ArrowRight size={18} />
              </button>
              <button
                onClick={() => navigate('about')}
                className="px-8 py-4 bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-200 rounded-lg font-semibold hover:bg-stone-50 dark:hover:bg-stone-700 transition-all hover:border-emerald-900/30 press"
              >
                {t('hero.learnMore')}
              </button>
            </div>
          </div>

          <div className="relative hidden md:block h-[500px] animate-scale-in" style={{ animationDelay: '0.3s' }}>
            <div className="absolute inset-0 bg-gradient-to-tr from-emerald-900 to-emerald-700 rounded-2xl rotate-3 opacity-10"></div>

            <div className="absolute inset-0 bg-stone-200 dark:bg-stone-800 rounded-2xl -rotate-3 border border-stone-300 dark:border-stone-700 flex items-center justify-center overflow-hidden">
              <div className="text-center p-8 opacity-40">
                <Users size={64} className="mx-auto mb-4 text-emerald-900" />
                <p className="font-serif italic text-stone-600 dark:text-stone-300">{t('hero.imagePlaceholder')}</p>
              </div>
            </div>

            <div className="absolute bottom-10 -left-10 bg-white dark:bg-stone-800 p-4 rounded-xl shadow-xl border-l-4 border-red-600 animate-float">
              <div className="flex items-center gap-3">
                <div className="bg-red-100 dark:bg-red-900/30 p-2 rounded-full text-red-700 dark:text-red-400">
                  <Heart size={20} fill="currentColor" />
                </div>
                <div>
                  <p className="text-xs text-stone-500 dark:text-stone-400 uppercase font-bold">{t('hero.community')}</p>
                  <p className="text-emerald-900 dark:text-yellow-400 font-bold text-lg">{t('hero.growing')}</p>
                </div>
              </div>
            </div>

            <div className="absolute top-10 -right-6 bg-emerald-900 text-white p-4 rounded-xl shadow-xl border-l-4 border-yellow-500 animate-float" style={{ animationDelay: '1s' }}>
              <div className="flex items-center gap-3">
                <div className="bg-yellow-500/20 p-2 rounded-full text-yellow-400">
                  <Globe size={20} />
                </div>
                <div>
                  <p className="text-xs text-yellow-400/80 uppercase font-bold">Depuis</p>
                  <p className="text-white font-bold text-lg">Jan. 2026</p>
                </div>
              </div>
            </div>
          </div>

        </div>

        <button
          onClick={() => {
            document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
          }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 group flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/80 dark:bg-stone-800/80 backdrop-blur-md border border-yellow-600/30 text-emerald-900 dark:text-yellow-400 text-xs font-semibold uppercase tracking-[0.2em] shadow-lg hover:shadow-xl hover:border-yellow-600 transition-all press"
          aria-label="Découvrir la suite"
        >
          <span>Découvrir</span>
          <svg
            width="14"
            height="14"
            viewBox="0 0 14 14"
            className="group-hover:translate-y-0.5 transition-transform"
          >
            <path d="M7 2 L7 11 M3 7 L7 11 L11 7" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </section>

      <ZelligeDivider className="container mx-auto px-4" />

      {/* Features */}
      <section id="features" className="py-20 bg-white dark:bg-stone-900">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto mb-16 reveal">
            <h2 className="text-3xl md:text-4xl font-serif font-bold text-emerald-900 mb-4">{t('features.title')}</h2>
            <div className="h-1 w-20 bg-yellow-500 mx-auto rounded-full mb-6"></div>
            <p className="text-stone-600 dark:text-stone-300">{t('features.subtitle')}</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="reveal tilt-card">
              <FeatureCard
                icon={<GraduationCap size={32} />}
                title={t('features.support.title')}
                desc={t('features.support.desc')}
              />
            </div>
            <div className="reveal reveal-delay-1 tilt-card">
              <FeatureCard
                icon={<Users size={32} />}
                title={t('features.integration.title')}
                desc={t('features.integration.desc')}
              />
            </div>
            <div className="reveal reveal-delay-2 tilt-card">
              <FeatureCard
                icon={<Calendar size={32} />}
                title={t('features.culture.title')}
                desc={t('features.culture.desc')}
              />
            </div>
          </div>
        </div>
      </section>

      <ZelligeDivider className="container mx-auto px-4" />

      {/* CTA */}
      <section className="py-20 md:py-24 bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-900 text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: 'radial-gradient(circle, #fbbf24 1px, transparent 1px)',
          backgroundSize: '40px 40px'
        }}></div>

        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-3xl mx-auto text-center reveal">
            <h2 className="text-4xl md:text-5xl font-serif font-bold mb-6 text-yellow-600">
              {t('cta.title')}
            </h2>
            <p className="text-xl mb-8 text-white/90">
              {t('cta.description')}
            </p>
            <button
              onClick={openJoin}
              className="px-10 py-5 bg-white text-emerald-900 font-bold rounded-lg shadow-xl hover:shadow-2xl transition-all transform hover:-translate-y-1 active:scale-95 flex items-center gap-3 mx-auto hover:bg-stone-50 press"
            >
              {t('cta.button')}
              <ArrowRight size={24} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
