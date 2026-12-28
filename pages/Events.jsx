import React, { useEffect, useState } from 'react';
import PageHeader from '../components/ui/PageHeader';
import EventCard from '../components/ui/EventCard';
import { Khatam, StarIcon } from '../components/ui/GeoIcons';
import { useLanguage } from '../src/contexts/LanguageContext';
import { supabase } from '../src/lib/supabase';
import { isUpcoming } from '../src/lib/events';

/**
 * Liste des événements publiés (la RLS n'en renvoie pas d'autres),
 * séparés en « à venir » et « passés ». Chaque carte mène à /events/<slug>.
 */
export default function Events({ navigate }) {
  const { t } = useLanguage();
  const [filter, setFilter] = useState('tous');
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error: err } = await supabase
        .from('events')
        .select('*')
        .eq('published', true)
        .order('event_date', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false });
      if (cancelled) return;
      if (err) {
        console.error('[events] fetch failed', err);
        setError(err.message || 'load_failed');
      } else {
        setEvents(data || []);
      }
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  const shown = filter === 'tous' ? events : events.filter((e) => e.category === filter);
  const upcoming = shown.filter(isUpcoming).reverse(); // le plus proche d'abord
  const past = shown.filter((e) => !isUpcoming(e));

  return (
    <div className="pt-10 min-h-screen animate-fade-in">
      <div className="container mx-auto px-4 md:px-8 py-12">
        <PageHeader title={t('events.title')} subtitle={t('events.subtitle')} />

        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState t={t} onRetry={() => window.location.reload()} />
        ) : events.length === 0 ? (
          <EmptyState t={t} />
        ) : (
          <>
            <div className="flex flex-wrap gap-3 mb-10">
              {[
                { label: t('events.filters.all'), value: 'tous' },
                { label: t('events.filters.social'), value: 'social' },
                { label: t('events.filters.cultural'), value: 'culturel' },
                { label: t('events.filters.academic'), value: 'academique' },
              ].map((item) => (
                <button
                  key={item.value}
                  onClick={() => setFilter(item.value)}
                  className={`px-5 py-2 rounded-md font-medium transition-colors ${filter === item.value
                    ? 'bg-emerald-900 text-white border border-emerald-900'
                    : 'bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-200 border border-stone-200 dark:border-stone-700 hover:border-emerald-900'
                    }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <h2 className="text-2xl font-serif font-bold text-emerald-900 mb-6">{t('events.upcoming')}</h2>
            {upcoming.length > 0 ? (
              <EventGrid events={upcoming} navigate={navigate} />
            ) : (
              <p className="text-stone-600 dark:text-stone-300">{t('events.noUpcoming')}</p>
            )}

            {past.length > 0 && (
              <section className="mt-14 pt-10 border-t border-stone-300 dark:border-stone-700">
                <h2 className="text-2xl font-serif font-bold text-emerald-900 mb-6">{t('events.past')}</h2>
                <EventGrid events={past} navigate={navigate} />
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** Grille sur ordinateur, défilement horizontal sur téléphone. */
function EventGrid({ events, navigate }) {
  return (
    <div className="swipe-track flex gap-4 overflow-x-auto px-1 -mx-1 pb-6 snap-x md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-8 md:overflow-visible md:p-0 md:m-0">
      {events.map((event) => (
        <div key={event.id} className="w-[85%] max-w-sm flex-shrink-0 md:w-auto md:max-w-none">
          <EventCard event={event} navigate={navigate} />
        </div>
      ))}
    </div>
  );
}

/* ===========================================================
 *  Loading / Error / Empty states
 * =========================================================== */

function LoadingState() {
  // Skeletons aux mêmes dimensions que les cards — pas de layout shift.
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="bg-white dark:bg-stone-800 rounded-lg overflow-hidden border border-stone-200 dark:border-stone-700 animate-pulse"
        >
          <div className="h-48 bg-stone-100 dark:bg-stone-700" />
          <div className="p-6 space-y-3">
            <div className="h-4 w-24 bg-stone-200 dark:bg-stone-700 rounded" />
            <div className="h-6 w-full bg-stone-200 dark:bg-stone-700 rounded" />
            <div className="h-4 w-32 bg-stone-200 dark:bg-stone-700 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ErrorState({ t, onRetry }) {
  return (
    <div className="max-w-md mx-auto text-center py-12">
      <Khatam size={40} className="mx-auto mb-5 text-red-700" />
      <h3 className="text-lg font-bold text-stone-800 dark:text-stone-100 mb-2">
        {t('events.errorTitle')}
      </h3>
      <p className="text-stone-600 dark:text-stone-300 mb-5 text-sm">
        {t('events.errorDesc')}
      </p>
      <button
        onClick={onRetry}
        className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-900 text-white rounded-md font-semibold hover:bg-emerald-800 transition-colors press"
      >
        {t('events.retry')}
      </button>
    </div>
  );
}

function EmptyState({ t }) {
  return (
    <div className="max-w-2xl mx-auto">
      <div className="relative overflow-hidden p-10 md:p-14 text-center bg-emerald-900">
        <div className="absolute inset-0 zellige text-dore opacity-10" />
        <div className="relative">
          <StarIcon size={56} className="mx-auto mb-6 text-white" />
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
            className="inline-flex items-center gap-2 px-6 py-3 bg-dore text-emerald-950 rounded-md font-semibold hover:bg-yellow-400 transition-colors"
          >
            {t('events.emptyCta')}
          </a>
        </div>
      </div>
    </div>
  );
}
