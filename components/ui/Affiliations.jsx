import React from 'react';
import { useLanguage } from '../../src/contexts/LanguageContext';

// Logo du consulat : déposer le fichier fourni par le consulat dans public/
// et indiquer son chemin ici. Vide, seul le texte s'affiche.
const CONSULATE_LOGO = '';

const ITEMS = [
  { key: 'consulate', logo: CONSULATE_LOGO },
  { key: 'collective', logo: '/logo-collectif.webp' },
];

/** Agrément du consulat et collectif dont l'association fait partie. */
export default function Affiliations({ className = '' }) {
  const { t } = useLanguage();
  return (
    <section className={className}>
      <h2 className="text-3xl font-serif font-bold text-emerald-900 mb-8">{t('affiliations.title')}</h2>
      <ul className="grid md:grid-cols-2 gap-x-12 border-b border-stone-300 dark:border-stone-700">
        {ITEMS.map(({ key, logo }) => (
          <li key={key} className="flex items-center gap-6 py-7 border-t border-stone-300 dark:border-stone-700">
            {logo && (
              <img src={logo} alt="" width="112" height="112" loading="lazy" className="w-24 h-24 sm:w-28 sm:h-28 flex-shrink-0 object-contain bg-white p-2 rounded-md" />
            )}
            <div>
              <h3 className="text-xl font-bold text-stone-900 dark:text-stone-100 mb-1">{t(`affiliations.${key}.title`)}</h3>
              <p className="text-stone-600 dark:text-stone-300 leading-relaxed">{t(`affiliations.${key}.desc`)}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
