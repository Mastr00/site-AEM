import React from 'react';
import { Home, ArrowLeft, Compass } from 'lucide-react';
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
        {/* Big "404" with Moroccan gradient */}
        <div className="relative inline-block mb-8">
          <div className="text-[9rem] md:text-[12rem] leading-none font-serif font-bold gradient-text-maroc select-none">
            404
          </div>
          <div className="absolute -top-4 -right-4 w-12 h-12 rounded-full bg-yellow-500/20 blur-2xl"></div>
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
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-emerald-900 hover:bg-emerald-800 text-white rounded-lg font-semibold shadow-lg transition-all press"
          >
            <Home size={18} />
            {t('notFound.home')}
          </button>
          <button
            onClick={() => window.history.length > 1 ? window.history.back() : navigate('home')}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-200 rounded-lg font-semibold hover:border-yellow-600 transition-all press"
          >
            <ArrowLeft size={18} />
            {t('notFound.back')}
          </button>
        </div>

        {/* Suggestions */}
        <div className="mt-12 pt-8 border-t border-stone-200 dark:border-stone-700">
          <p className="text-sm text-stone-500 dark:text-stone-400 mb-4 flex items-center justify-center gap-2">
            <Compass size={16} />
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
      className="px-4 py-2 rounded-full text-sm font-medium bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 border border-stone-200 dark:border-stone-700 hover:bg-emerald-900 hover:text-white hover:border-emerald-900 transition-all press"
    >
      {label}
    </button>
  );
}
