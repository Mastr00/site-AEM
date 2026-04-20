import React, { useState } from 'react';
import { Instagram, Calendar, BadgeCheck, X } from 'lucide-react';
import EventCard from '../components/ui/EventCard';
import ZelligeDivider from '../components/ui/ZelligeDivider';
import { useLanguage } from '../src/contexts/LanguageContext';
import { useScrollReveal } from '../src/hooks/useScrollReveal';

export default function Events() {
    const { t } = useLanguage();
    const [filter, setFilter] = useState('tous');
    const [selectedEvent, setSelectedEvent] = useState(null);
    useScrollReveal();

    const allEvents = [
        { 
            id: 2,
            date: '17 Janvier', 
            title: 'Jumelage Historique : Partenariat entre Nice et Dakhla', 
            location: 'Mairie de Nice', 
            image: '/event-dakhla-1.jpg', 
            imageColor: 'bg-stone-100',
            tag: 'Institutionnel', 
            category: 'culturel',
            description: "Une journée marquante pour l'amitié maroco-française !\n\nLe samedi 17 janvier, M. Christian Estrosi, Maire de Nice, et M. Erragheb Hormatollah, Président du Conseil de la ville de Dakhla, ont officiellement signé une lettre d’intention liant les deux villes vers un jumelage d'exception.\n\nCet accord solennel souligne l’ambition commune d’approfondir le partenariat stratégique entre Nice et Dakhla et de renforcer les liens culturels, universitaires et économiques. \n\nCette cérémonie de signature prestigieuse s’est déroulée en présence de Son Excellence M. Mohamed El Hamouli, Consul Général du Royaume du Maroc à Marseille, honorant de sa présence ce bel engagement bilatéral.",
            gallery: ['/event-dakhla-2.jpg', '/event-dakhla-3.jpeg', '/event-dakhla-4.jpeg']
        },
        { 
            id: 1,
            date: '14 Février', 
            title: 'Partenariat Stratégique : Rencontre avec Attijariwafa bank', 
            location: 'Agence Attijariwafa bank, Nice', 
            image: '/event-attijari-logo.png', 
            imageColor: 'bg-white',
            tag: 'Partenariat', 
            category: 'social',
            description: "Un moment convivial et prometteur marquant le début de notre collaboration !\n\nLors d'un brunch généreusement offert par notre nouveau partenaire Attijariwafa bank, nous avons été conviés par M. Saïd Hassissi, directeur de l'agence de Nice.\n\nCet événement a également été l'occasion pour notre présidente, Hinda Dakoune, de participer à une réunion d'échange prestigieuse avec M. Karim Kasri (DGA en charge du Pôle Banque de Détail Europe) et M. Khalil Mahmoudy (Directeur Réseau France Sud).\n\nNous remercions chaleureusement toute l'équipe d'Attijariwafa bank pour leur accueil et leur confiance envers les étudiants marocains de la région.",
            gallery: ['/event-attijari-1.jpeg', '/event-attijari-2.jpeg']
        }
    ];

    const filteredEvents = filter === 'tous'
        ? allEvents
        : allEvents.filter(event => event.category === filter);

    const hasRealEvents = true;

    return (
        <>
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
                            {filteredEvents.map((event) => (
                                <EventCard key={event.id} {...event} onClick={() => setSelectedEvent(event)} />
                            ))}
                        </div>
                        <div className="md:hidden swipe-track flex gap-4 overflow-x-auto px-1 -mx-1 pb-6 snap-x">
                            {filteredEvents.map((event) => (
                                <div key={event.id} className="w-[85%] max-w-sm flex-shrink-0">
                                    <EventCard {...event} onClick={() => setSelectedEvent(event)} />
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

            {/* Modal for Event Details */}
            {selectedEvent && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in" onClick={() => setSelectedEvent(null)}>
                    <div 
                        className="bg-white dark:bg-stone-800 rounded-3xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl relative animate-scale-in"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button 
                            onClick={() => setSelectedEvent(null)}
                            className="absolute top-4 right-4 bg-black/10 hover:bg-black/20 dark:bg-white/10 dark:hover:bg-white/20 p-2 rounded-full transition-colors z-10"
                        >
                            <X size={20} className="text-stone-800 dark:text-white" />
                        </button>
                        
                        <div className="w-full h-48 md:h-64 bg-stone-100 dark:bg-stone-700 flex items-center justify-center bg-contain bg-center bg-no-repeat relative" style={{ backgroundImage: `url(${selectedEvent.image})` }}>
                            {/* Logo ou image principale */}
                        </div>

                        <div className="p-6 md:p-8">
                            <div className="flex flex-wrap items-center gap-4 mb-4">
                                <span className="px-3 py-1 bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400 rounded-full text-xs font-bold uppercase tracking-wider">
                                    {selectedEvent.tag}
                                </span>
                                <div className="flex items-center gap-1 text-red-600 dark:text-red-400 font-bold text-sm">
                                    <Calendar size={16} />
                                    {selectedEvent.date}
                                </div>
                            </div>
                            
                            <h2 className="text-2xl md:text-3xl font-bold font-serif text-emerald-900 dark:text-yellow-400 mb-6">
                                {selectedEvent.title}
                            </h2>

                            <div className="prose prose-stone dark:prose-invert max-w-none mb-8">
                                {selectedEvent.description.split('\n').map((para, i) => (
                                    <p key={i} className="mb-4 text-stone-600 dark:text-stone-300 leading-relaxed text-sm md:text-base">
                                        {para}
                                    </p>
                                ))}
                            </div>

                            {/* Galerie */}
                            {selectedEvent.gallery && selectedEvent.gallery.length > 0 && (
                                <div className="mt-8">
                                    <h3 className="text-lg font-bold text-stone-800 dark:text-stone-200 mb-4 border-b border-stone-200 dark:border-stone-700 pb-2">
                                        Galerie de l'événement
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        {selectedEvent.gallery.map((img, i) => (
                                            <div key={i} className="rounded-xl overflow-hidden aspect-video bg-stone-100 dark:bg-stone-700">
                                                <img src={img} alt={`Galerie ${i+1}`} className="w-full h-full object-cover hover:scale-105 transition-transform duration-500" />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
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
