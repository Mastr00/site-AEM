import React from 'react';
import { useLanguage } from '../../src/contexts/LanguageContext';
import { displayDate, displayTime, eventSlug } from '../../src/lib/events';

// image_bg est un code court en base (white / stone / emerald)
export const IMAGE_BG = { white: 'bg-white', stone: 'bg-stone-100', emerald: 'bg-emerald-50' };

export default function EventCard({ event, navigate }) {
  const { t, language } = useLanguage();
  const slug = eventSlug(event);
  const time = displayTime(event);
  return (
    <a
      href={`/events/${slug}`}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        navigate('event', slug);
      }}
      className="bg-white dark:bg-stone-800 rounded-lg overflow-hidden border border-stone-200 dark:border-stone-700 hover:border-emerald-900 dark:hover:border-yellow-400 transition-colors group flex flex-col h-full"
    >
      <div className={`h-48 ${event.cover_image ? IMAGE_BG[event.image_bg] || 'bg-stone-100' : 'bg-emerald-900'} relative overflow-hidden bg-center bg-contain bg-no-repeat`} style={event.cover_image ? { backgroundImage: `url("${event.cover_image}")` } : {}}>
        {!event.cover_image && <div className="absolute inset-0 zellige text-dore opacity-20" />}
        {event.tag && <div className="absolute top-4 start-4 bg-emerald-900 px-3 py-1 rounded text-xs font-semibold text-white first-letter:uppercase">{event.tag}</div>}
      </div>
      <div className="p-6 flex-1 flex flex-col">
        <p className="text-red-700 dark:text-red-400 font-medium text-sm mb-2">
          <span className="inline-block first-letter:uppercase">{displayDate(event, language)}</span>
          {time && <> · <bdi>{time}</bdi></>}
        </p>
        <h3 className="text-xl font-bold text-stone-800 dark:text-stone-100 mb-2 group-hover:text-emerald-900 dark:group-hover:text-yellow-400 transition-colors">{event.title}</h3>
        {event.location && <p className="text-stone-500 dark:text-stone-400 text-sm">{event.location}</p>}
        <span className="mt-auto pt-5 text-sm font-semibold text-emerald-900 dark:text-yellow-400 group-hover:underline underline-offset-4">{t('events.viewDetails')}</span>
      </div>
    </a>
  );
}
