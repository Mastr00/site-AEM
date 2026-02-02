import React from 'react';
import { ArrowRight, Users, Heart, Calendar, Globe, GraduationCap } from 'lucide-react';
import FeatureCard from '../components/ui/FeatureCard';
import { useLanguage } from '../src/contexts/LanguageContext';

export default function Home({ navigate }) {
  const { t } = useLanguage();
  return (
    <div className="animate-fade-in">
      {/* Hero Section - Style moderne comme le code de référence */}
      <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden">
        {/* Background avec motifs */}
        <div className="absolute inset-0 bg-stone-100">
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-emerald-900/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4"></div>
          <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-red-700/5 rounded-full blur-3xl translate-y-1/3 -translate-x-1/4"></div>
          {/* Zellige pattern marocain CSS */}
          <div className="absolute inset-0 zellige-pattern-css"></div>
        </div>

        <div className="container mx-auto px-4 sm:px-6 md:px-8 relative z-10 grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-center">

          {/* Left Column - Content */}
          <div className="text-center md:text-left space-y-6 animate-slide-up">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-yellow-600/10 border border-yellow-600/30 text-yellow-700 text-xs font-bold uppercase tracking-widest mb-2">
              <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse"></span>
              {t('hero.badge')}
            </div>

            {/* Main Heading */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-7xl font-serif font-bold leading-tight md:leading-[1.1]">
              <span className="text-emerald-900 block">{t('hero.title1')}</span>
              <span className="text-emerald-900 block">{t('hero.title2')}</span>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-700 to-red-500 block">
                {t('hero.title3')}
              </span>
            </h1>

            {/* Description */}
            <p className="text-base sm:text-lg md:text-xl text-stone-600 max-w-lg mx-auto md:mx-0 leading-relaxed">
              {t('hero.description')}
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center md:justify-start pt-4">
              <button
                onClick={() => navigate('contact')}
                className="px-8 py-4 bg-emerald-900 text-white rounded-lg font-semibold hover:bg-emerald-800 transition-all shadow-xl shadow-emerald-900/20 hover:scale-105 flex items-center justify-center gap-2"
              >
                {t('hero.cta')} <ArrowRight size={18} />
              </button>
              <button
                onClick={() => navigate('about')}
                className="px-8 py-4 bg-white border border-stone-200 text-stone-700 rounded-lg font-semibold hover:bg-stone-50 transition-all hover:border-emerald-900/30"
              >
                {t('hero.learnMore')}
              </button>
            </div>
          </div>

          {/* Right Column - Image Mockup */}
          <div className="relative hidden md:block h-[500px] animate-scale-in" style={{ animationDelay: '0.3s' }}>
            {/* Decorative backgrounds */}
            <div className="absolute inset-0 bg-gradient-to-tr from-emerald-900 to-emerald-700 rounded-2xl rotate-3 opacity-10"></div>

            {/* Main mockup card */}
            <div className="absolute inset-0 bg-stone-200 rounded-2xl -rotate-3 border border-stone-300 flex items-center justify-center overflow-hidden">
              <div className="text-center p-8 opacity-40">
                <Users size={64} className="mx-auto mb-4 text-emerald-900" />
                <p className="font-serif italic text-stone-600">Photo de groupe / Événement</p>
              </div>
            </div>

            {/* Floating Stats Card */}
            <div className="absolute bottom-10 -left-10 bg-white p-4 rounded-xl shadow-xl border-l-4 border-red-600 animate-float">
              <div className="flex items-center gap-3">
                <div className="bg-red-100 p-2 rounded-full text-red-700">
                  <Heart size={20} fill="currentColor" />
                </div>
                <div>
                  <p className="text-xs text-stone-500 uppercase font-bold">Communauté</p>
                  <p className="text-emerald-900 font-bold text-lg">+500 Membres</p>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
          <div className="w-6 h-10 border-2 border-yellow-600 rounded-full flex items-start justify-center p-2">
            <div className="w-1 h-2 bg-yellow-600 rounded-full"></div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl md:text-4xl font-serif font-bold text-emerald-900 mb-4">Nos Piliers</h2>
            <div className="h-1 w-20 bg-yellow-500 mx-auto rounded-full mb-6"></div>
            <p className="text-stone-600">L'AEM s'engage pour faciliter l'intégration et la réussite de chaque étudiant marocain à Nice.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 stagger-children">
            <FeatureCard
              icon={<GraduationCap size={32} />}
              title="Accompagnement"
              desc="Aide aux démarches administratives, logement et inscription universitaire pour les nouveaux arrivants."
            />
            <FeatureCard
              icon={<Users size={32} />}
              title="Intégration"
              desc="Rencontres, parrainages et sorties pour créer des liens forts dès votre arrivée sur la Côte d'Azur."
            />
            <FeatureCard
              icon={<Calendar size={32} />}
              title="Culture"
              desc="Promotion de la culture marocaine à travers des événements festifs et gastronomiques."
            />
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 md:py-24 bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-900 text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: 'radial-gradient(circle, #fbbf24 1px, transparent 1px)',
          backgroundSize: '40px 40px'
        }}></div>

        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-4xl md:text-5xl font-serif font-bold mb-6">
              Prêt à Rejoindre l'Aventure ?
            </h2>
            <p className="text-xl mb-8 text-white/90">
              Devenez membre de la communauté AEM Nice-PACA et participez à notre mission de solidarité et d'excellence.
            </p>
            <button
              onClick={() => navigate('contact')}
              className="px-10 py-5 bg-white text-emerald-900 font-bold rounded-lg shadow-xl hover:shadow-2xl transition-all transform hover:-translate-y-1 active:scale-95 flex items-center gap-3 mx-auto hover:bg-stone-50"
            >
              Contactez-nous
              <ArrowRight size={24} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
