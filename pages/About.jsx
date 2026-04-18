import React from 'react';
import { Users, Award, Target, Heart, BadgeCheck, Calendar } from 'lucide-react';
import { useLanguage } from '../src/contexts/LanguageContext';
import { useScrollReveal } from '../src/hooks/useScrollReveal';
import ZelligeDivider from '../components/ui/ZelligeDivider';
import FAQ from '../components/ui/FAQ';

export default function About() {
  const { t } = useLanguage();
  useScrollReveal();

  const timeline = [
    { year: t('about.timeline.item1Year'), event: t('about.timeline.item1'), color: 'emerald' },
    { year: t('about.timeline.item2Year'), event: t('about.timeline.item2'), color: 'red' },
    { year: t('about.timeline.item3Year'), event: t('about.timeline.item3'), color: 'yellow' },
    { year: t('about.timeline.item4Year'), event: t('about.timeline.item4'), color: 'emerald' },
  ];

  const colorMap = {
    emerald: 'bg-emerald-900 text-yellow-500',
    red: 'bg-red-700 text-yellow-200',
    yellow: 'bg-yellow-600 text-emerald-900',
  };

  return (
    <div className="pt-10 min-h-screen animate-fade-in">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-900/10 dark:bg-yellow-500/10 border border-emerald-900/20 dark:border-yellow-500/30 text-emerald-900 dark:text-yellow-400 text-xs font-bold uppercase tracking-widest mb-4 reveal">
            <BadgeCheck size={14} />
            <span>Association Loi 1901 — RNA W062020853</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-serif font-bold text-emerald-900 mb-6 reveal">{t('about.title')}</h1>

          {/* Hero Banner */}
          <div className="w-full h-64 md:h-80 rounded-2xl mb-12 overflow-hidden relative shadow-2xl reveal">
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-900 via-emerald-800 to-red-900"></div>
            <div className="absolute inset-0 opacity-20" style={{
              backgroundImage: 'radial-gradient(circle at 25% 25%, #fbbf24 2px, transparent 2px), radial-gradient(circle at 75% 75%, #fbbf24 2px, transparent 2px)',
              backgroundSize: '50px 50px'
            }}></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center px-4">
                <span className="block text-yellow-400 font-serif text-4xl md:text-6xl font-bold drop-shadow-xl">AEM NICE-PACA</span>
                <span className="block text-white/80 mt-2 text-sm md:text-base tracking-[0.3em] uppercase">جمعية الطلبة المغاربة</span>
              </div>
            </div>
          </div>

          <div className="space-y-8 text-lg text-stone-700 dark:text-stone-300 leading-relaxed mb-16">
            <p className="reveal">
              {t('about.intro1')}
            </p>
            <p className="reveal reveal-delay-1">
              {t('about.intro2')}
            </p>

            <div className="grid md:grid-cols-2 gap-6 mt-12">
              <div className="glass-card p-8 rounded-xl border-l-4 border-emerald-600 tilt-card reveal">
                <Target className="text-emerald-900 mb-4" size={32} />
                <h3 className="text-xl font-bold text-emerald-900 mb-3">{t('about.vision.title')}</h3>
                <p className="text-sm">{t('about.vision.desc')}</p>
              </div>
              <div className="glass-card p-8 rounded-xl border-l-4 border-red-600 tilt-card reveal reveal-delay-1">
                <Heart className="text-red-900 dark:text-red-400 mb-4" size={32} />
                <h3 className="text-xl font-bold text-red-900 dark:text-red-400 mb-3">{t('about.values.title')}</h3>
                <p className="text-sm">{t('about.values.desc')}</p>
              </div>
            </div>
          </div>

          <ZelligeDivider />

          {/* Timeline — vertical gold line */}
          <div className="mb-16">
            <h2 className="text-3xl font-serif font-bold text-stone-800 dark:text-stone-100 mb-10 text-center reveal">{t('about.timelineTitle')}</h2>
            <div className="relative pl-6 md:pl-0">
              {/* Vertical gold line */}
              <div className="absolute left-8 md:left-1/2 top-2 bottom-2 w-1 bg-gradient-to-b from-yellow-600 via-yellow-500 to-yellow-600/20 md:-translate-x-1/2 rounded-full shadow-[0_0_8px_rgba(212,175,55,0.4)]"></div>

              <div className="space-y-10">
                {timeline.map((item, idx) => (
                  <div
                    key={idx}
                    className={`relative flex flex-col md:flex-row items-start md:items-center gap-6 reveal ${idx % 2 === 0 ? 'md:flex-row' : 'md:flex-row-reverse'}`}
                  >
                    {/* Year bubble */}
                    <div className="absolute left-8 md:left-1/2 w-4 h-4 md:w-5 md:h-5 -translate-x-[6px] md:-translate-x-1/2 rounded-full bg-yellow-500 ring-4 ring-yellow-500/30 shadow-lg z-10"></div>

                    {/* Content card */}
                    <div className="ml-14 md:ml-0 md:w-[calc(50%-2rem)]">
                      <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold mb-2 ${colorMap[item.color]}`}>
                        <Calendar size={12} />
                        {item.year}
                      </div>
                      <div className="bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl p-5 shadow-sm hover:shadow-md hover:border-yellow-600/40 transition-all tilt-card">
                        <p className="text-stone-700 dark:text-stone-200 text-sm md:text-base leading-relaxed">{item.event}</p>
                      </div>
                    </div>

                    {/* Spacer (desktop) */}
                    <div className="hidden md:block md:w-[calc(50%-2rem)]"></div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <ZelligeDivider />

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
            <StatCard icon={Users} value="Open" label={t('about.stats.members')} color="emerald" />
            <StatCard icon={Calendar} value="2026" label={t('about.stats.experience')} color="red" />
            <StatCard icon={Award} value="ESS" label="Économie Solidaire" color="yellow" />
            <StatCard icon={Target} value="100%" label={t('about.stats.devoted')} color="emerald" />
          </div>

          {/* FAQ — discreet, collapsed by default */}
          <FAQ />
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, value, label, color }) {
  const bg = {
    emerald: 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-300',
    red:     'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-900 dark:text-red-300',
    yellow:  'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800 text-yellow-700 dark:text-yellow-300',
  };
  return (
    <div className={`text-center p-6 rounded-xl border tilt-card reveal press ${bg[color]}`}>
      <Icon className="mx-auto mb-3" size={32} />
      <div className="text-3xl font-bold">{value}</div>
      <div className="text-sm text-stone-600 dark:text-stone-300 mt-1">{label}</div>
    </div>
  );
}
