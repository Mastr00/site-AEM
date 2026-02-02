import React, { useState } from 'react';
import EventCard from '../components/ui/EventCard';
import { useLanguage } from '../src/contexts/LanguageContext';

export default function Events() {
    const { t } = useLanguage();
    const [filter, setFilter] = useState('tous');

    const allEvents = [
        { date: '15 FÉV', title: 'Soirée d\'Intégration 2026', location: 'Campus Nice', imageColor: 'bg-red-100', tag: 'Social', category: 'social' },
        { date: '28 FÉV', title: 'Ftour Collectif Ramadan', location: 'Salle des Assos', imageColor: 'bg-emerald-100', tag: 'Culturel', category: 'culturel' },
        { date: '12 MAR', title: 'Conférence Carrières Tech', location: 'Amphithéâtre A', imageColor: 'bg-yellow-100', tag: 'Académique', category: 'academique' },
        { date: '20 MAR', title: 'Tournoi de Football AEM', location: 'Stade Municipal', imageColor: 'bg-red-100', tag: 'Sport', category: 'social' },
        { date: '05 AVR', title: 'Souq Marocain (Marché)', location: 'Place Garibaldi', imageColor: 'bg-emerald-100', tag: 'Culturel', category: 'culturel' },
        { date: '18 AVR', title: 'Soirée Networking Alumni', location: 'Co-working Space', imageColor: 'bg-yellow-100', tag: 'Réseau', category: 'academique' },
        { date: '10 MAI', title: 'Excursion Gorges du Verdon', location: 'Verdon', imageColor: 'bg-emerald-100', tag: 'Aventure', category: 'social' },
        { date: '25 MAI', title: 'Concert de Music Marocaine', location: 'Théâtre de Verdure', imageColor: 'bg-red-100', tag: 'Culturel', category: 'culturel' },
    ];

    const filteredEvents = filter === 'tous'
        ? allEvents
        : allEvents.filter(event => event.category === filter);

    return (
        <div className="pt-10 min-h-screen animate-fade-in bg-stone-50">
            <div className="container mx-auto px-4 py-12">
                <div className="text-center mb-12">
                    <h1 className="text-4xl md:text-5xl font-serif font-bold text-emerald-900 mt-2 mb-4 animate-slide-down">{t('events.title')}</h1>
                    <p className="text-lg text-stone-600 max-w-2xl mx-auto animate-slide-up">
                        {t('events.subtitle')}
                    </p>
                </div>

                {/* Filter Buttons */}
                <div className="flex flex-wrap justify-center gap-3 mb-12 animate-scale-in">
                    {[
                        { label: t('events.filters.all'), value: 'tous' },
                        { label: t('events.filters.social'), value: 'social' },
                        { label: t('events.filters.cultural'), value: 'culturel' },
                        { label: t('events.filters.academic'), value: 'academique' },
                    ].map((item) => (
                        <button
                            key={item.value}
                            onClick={() => setFilter(item.value)}
                            className={`px-6 py-2 rounded-full font-semibold transition-all duration-300 transform hover:-translate-y-0.5 ${filter === item.value
                                ? 'bg-emerald-900 text-white shadow-lg'
                                : 'bg-white text-stone-700 border border-stone-200 hover:border-emerald-300'
                                }`}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>

                {/* Events Grid */}
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 stagger-children">
                    {filteredEvents.map((event, idx) => (
                        <EventCard
                            key={idx}
                            date={event.date}
                            title={event.title}
                            location={event.location}
                            imageColor={event.imageColor}
                            tag={event.tag}
                        />
                    ))}
                </div>

                {filteredEvents.length === 0 && (
                    <div className="text-center py-20">
                        <p className="text-stone-500 text-lg">{t('events.noEvents')}</p>
                    </div>
                )}
            </div>
        </div>
    );
}