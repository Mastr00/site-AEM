import React, { useEffect, useState } from 'react';
import { supabase } from '../../src/lib/supabase';
import { useLanguage } from '../../src/contexts/LanguageContext';
import { displayDate, displayTime, eventSlug, todayInParis } from '../../src/lib/events';

/** Prochain événement, sur l'accueil. N'affiche rien s'il n'y en a pas. */
export default function NextEvent({ navigate }) {
  const { t, language } = useLanguage();
  const [event, setEvent] = useState(null);

  useEffect(() => {
    let cancelled = false;
    supabase
      .from('events')
      .select('*')
      .eq('published', true)
      .gte('event_date', todayInParis())
      .order('event_date', { ascending: true })
      .limit(1)
      .then(({ data }) => { if (!cancelled) setEvent(data?.[0] || null); });
    return () => { cancelled = true; };
  }, []);

  if (!event) return null;
  const time = displayTime(event);

  return (
    <section className="container mx-auto px-4 sm:px-6 md:px-8">
      <div className="bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <p className="text-red-700 dark:text-red-400 font-medium mb-1">{t('events.next')}</p>
          <h2 className="text-2xl md:text-3xl font-serif font-bold text-emerald-900 mb-2">{event.title}</h2>
          <p className="text-stone-600 dark:text-stone-300">
            <span className="inline-block first-letter:uppercase">{displayDate(event, language)}</span>
            {time && <> · <bdi>{time}</bdi></>}
            {event.location && ` · ${event.location}`}
          </p>
        </div>
        <button
          onClick={() => navigate('event', eventSlug(event))}
          className="px-7 py-3.5 bg-emerald-900 text-white rounded-md font-semibold hover:bg-emerald-800 transition-colors flex-shrink-0"
        >
          {event.registration_open ? t('events.join') : t('events.viewDetails')}
        </button>
      </div>
    </section>
  );
}
