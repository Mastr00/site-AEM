import React from 'react';
import { StarIcon } from '../components/ui/GeoIcons';
import { useLanguage } from '../src/contexts/LanguageContext';

/**
 * 404 page — shown whenever the current URL doesn't match any known route.
 * Keeps the user inside the SPA with two clear escape hatches.
 */
export default function NotFound({ navigate }) {
  const { t } = useLanguage();

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16 animate-fade-in">
      <div className="max-w-lg w-full text-center">
        {/* 404, le zéro est une étoile de zellige */}
        <div role="img" aria-label="404" dir="ltr" className="flex items-center justify-center gap-3 mb-8 text-[8rem] md:text-[10rem] leading-none font-serif font-bold text-emerald-900 select-none">
          <span>4</span>
          <StarIcon size={104} />
          <span>4</span>
        </div>

        <h1 className="text-3xl md:text-4xl font-serif font-bold text-emerald-900 dark:text-yellow-400 mb-3">
          {t('notFound.title')}
        </h1>
        <p className="text-stone-600 dark:text-stone-300 mb-10 leading-relaxed">
          {t('notFound.description')}
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={() => navigate('home')}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-emerald-900 hover:bg-emerald-800 text-white rounded-lg font-semibold transition-colors"
          >
            {t('notFound.home')}
          </button>
          <button
            onClick={() => window.history.length > 1 ? window.history.back() : navigate('home')}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-200 rounded-lg font-semibold hover:border-yellow-600 transition-all press"
          >
            {t('notFound.back')}
          </button>
        </div>

        {/* Suggestions */}
        <div className="mt-12 pt-8 border-t border-stone-200 dark:border-stone-700">
          <p className="text-sm text-stone-500 dark:text-stone-400 mb-4 flex items-center justify-center gap-2">
            {t('notFound.suggestions')}
          </p>
          <div className="flex flex-wrap gap-2 justify-center">
            <SuggestionChip onClick={() => navigate('about')} label={t('nav.about')} />
            <SuggestionChip onClick={() => navigate('events')} label={t('nav.events')} />
            <SuggestionChip onClick={() => navigate('join')} label={t('nav.join')} />
            <SuggestionChip onClick={() => navigate('contact')} label={t('nav.contact')} />
          </div>
        </div>
      </div>
    </div>
  );
}

function SuggestionChip({ onClick, label }) {
  return (
    <button
      onClick={onClick}
      className="px-2 py-1 text-emerald-900 underline underline-offset-4 decoration-dore hover:text-red-700"
    >
      {label}
    </button>
  );
}
