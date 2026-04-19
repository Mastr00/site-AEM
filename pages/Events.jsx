import React, { useState } from 'react';
import { Instagram, Calendar, BadgeCheck } from 'lucide-react';
import EventCard from '../components/ui/EventCard';
import ZelligeDivider from '../components/ui/ZelligeDivider';
import { useLanguage } from '../src/contexts/LanguageContext';
import { useScrollReveal } from '../src/hooks/useScrollReveal';

export default function Events() {
    const { t } = useLanguage();
    const [filter, setFilter] = useState('tous');
    useScrollReveal();

    // TODO: replace with real events once confirmed
    const allEvents = [
        { date: 'À venir', title: 'Événement à définir', location: 'Lieu à préciser', imageColor: 'bg-emerald-100', tag: 'Bientôt', category: 'social' },
        { date: 'À venir', title: 'Événement à définir', location: 'Lieu à préciser', imageColor: 'bg-red-100', tag: 'Bientôt', category: 'culturel' },
    ];

    const filteredEvents = filter === 'tous'
        ? allEvents
        : allEvents.filter(event => event.category === filter);

    const hasRealEvents = false; // switch to true once you add real events

    return (
        <div className="pt-10 min-h-screen animate-fade-in bg-stone-50 dark:bg-stone-900">
            <div className="container mx-auto px-4 py-12">
                <div className="text-center mb-12">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-yellow-600/10 border border-yellow-600/30 text-yellow-700 dark:text-yellow-400 text-xs font-bold uppercase tracking-widest mb-4 reveal">
                        <BadgeCheck size={14} />
                        <span>{t('events.programTag')}</span>
                    </div>
                    <h1 className="text-4xl md:text-5xl font-serif font-bold text-emerald-900 dark:text-yellow-400 mt-2 mb-4 reveal">{t('events.title')}</h1>
                    <p className="text-lg text-stone-600 dark:text-stone-300 max-w-2xl mx-auto reveal reveal-delay-1">
                        {t('events.subtitle')}
                    </p>
                </div>

                {hasRealEvents ? (
                    <>
                        {/* Filter Buttons */}
                        <div className="flex flex-wrap justify-center gap-3 mb-12 reveal">
                            {[
                                { label: t('events.filters.all'), value: 'tous' },
                                { label: t('events.filters.social'), value: 'social' },
                                { label: t('events.filters.cultural'), value: 'culturel' },
                                { label: t('events.filters.academic'), value: 'academique' },
                            ].map((item) => (
                                <button
                                    key={item.value}
                                    onClick={() => setFilter(item.value)}
                                    className={`px-6 py-2 rounded-full font-semibold transition-all duration-300 transform hover:-translate-y-0.5 press ${filter === item.value
                                        ? 'bg-emerald-900 text-white shadow-lg'
                                        : 'bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-200 border border-stone-200 dark:border-stone-700 hover:border-emerald-300'
                                        }`}
                                >
                                    {item.label}
                                </button>
                            ))}
                        </div>

                        {/* Events — desktop grid + mobile swipe */}
                        <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-8 stagger-children">
                            {filteredEvents.map((event, idx) => (
                                <EventCard key={idx} {...event} />
                            ))}
                        </div>
                        <div className="md:hidden swipe-track flex gap-4 overflow-x-auto px-1 -mx-1 pb-6 snap-x">
                            {filteredEvents.map((event, idx) => (
                                <div key={idx} className="w-[85%] max-w-sm">
                                    <EventCard {...event} />
                                </div>
                            ))}
                        </div>
                        <p className="md:hidden text-center text-xs text-stone-500 dark:text-stone-400 italic">← Glissez pour voir plus →</p>
                    </>
                ) : (
                    <EmptyState t={t} />
                )}
            </div>
        </div>
    );
}

function EmptyState({ t }) {
    return (
        <div className="max-w-2xl mx-auto reveal">
            <ZelligeDivider />
            <div className="relative rounded-3xl overflow-hidden p-10 md:p-14 text-center bg-gradient-to-br from-emerald-900 via-emerald-800 to-red-900 shadow-2xl">
                <div
                    className="absolute inset-0 opacity-15 pointer-events-none"
                    style={{
                        backgroundImage:
                            'radial-gradient(circle at 20% 20%, #fbbf24 2px, transparent 2px), radial-gradient(circle at 80% 80%, #fbbf24 2px, transparent 2px)',
                        backgroundSize: '50px 50px',
                    }}
                ></div>
                <div className="relative">
                    <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-yellow-500/20 border border-yellow-500/40 mb-6 animate-float">
                        <Calendar size={36} className="text-yellow-400" />
                    </div>
                    <h2 className="text-3xl md:text-4xl font-serif font-bold text-white mb-4">
                        {t('events.emptyTitle')}
                    </h2>
                    <p className="text-white/80 max-w-lg mx-auto mb-8 leading-relaxed">
                        {t('events.emptyDesc')}
                    </p>
                    <a
                        href="https://www.instagram.com/aem_paca?igsh=MXN1cXJxNHRoajNqaQ=="
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-6 py-3 bg-white text-emerald-900 rounded-full font-bold shadow-lg hover:bg-yellow-400 transition-colors press"
                    >
                        <Instagram size={20} />
                        {t('events.emptyCta')}
                    </a>
                </div>
            </div>
            <ZelligeDivider />
        </div>
    );
}
