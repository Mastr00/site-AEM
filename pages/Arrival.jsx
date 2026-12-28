import React from 'react';
import PageHeader from '../components/ui/PageHeader';
import { Khatam } from '../components/ui/GeoIcons';
import { useLanguage } from '../src/contexts/LanguageContext';

// Les textes sont dans les fichiers de langue, les adresses ici : elles sont
// communes aux trois langues. Même ordre que `links` dans les traductions.
const SECTIONS = [
  { id: 'permit', urls: [
    'https://www.service-public.gouv.fr/particuliers/vosdroits/R52684',
    'https://www.service-public.gouv.fr/particuliers/vosdroits/R57629',
    'https://www.service-public.gouv.fr/particuliers/vosdroits/F17279',
  ] },
  { id: 'bank', urls: ['https://www.service-public.gouv.fr/particuliers/vosdroits/F2417'] },
  { id: 'transport', urls: [
    'https://www.lignesdazur.com',
    'https://www.ter.sncf.com/sud-provence-alpes-cote-d-azur/tarifs-cartes/cartes-reduction/pass-zou-etudes',
  ] },
  { id: 'health', urls: [
    'https://etudiant-etranger.ameli.fr',
    'https://univ-cotedazur.fr/vie-des-campus/sante-aide-sociale',
    'https://santepsy.etudiant.gouv.fr',
  ] },
];

export default function Arrival() {
  const { t } = useLanguage();
  return (
    <div className="pt-10 min-h-screen animate-fade-in">
      <div className="container mx-auto px-4 md:px-8 py-12">
        <div className="max-w-5xl">
          <PageHeader title={t('arrival.title')} subtitle={t('arrival.subtitle')} />

          <nav className="flex flex-wrap gap-x-6 gap-y-2 mb-10">
            {SECTIONS.map(({ id }) => (
              <a key={id} href={`#${id}`} className="font-semibold text-emerald-900 dark:text-yellow-400 underline underline-offset-4 decoration-dore">
                {t(`arrival.${id}.title`)}
              </a>
            ))}
          </nav>

          {SECTIONS.map(({ id, urls }) => (
            <section key={id} id={id} className="scroll-mt-28 grid md:grid-cols-[1fr_2fr] gap-x-12 gap-y-5 py-10 border-t border-stone-300 dark:border-stone-700">
              <h2 className="text-2xl font-serif font-bold text-emerald-900">{t(`arrival.${id}.title`)}</h2>
              <div>
                <ul className="space-y-4">
                  {t(`arrival.${id}.steps`).map((step) => (
                    <li key={step} className="flex gap-3 text-stone-700 dark:text-stone-200 leading-relaxed">
                      <Khatam size={12} className="text-dore flex-shrink-0 mt-2" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
                <ul className="mt-6 space-y-2">
                  {t(`arrival.${id}.links`).map((label, i) => (
                    <li key={label}>
                      <a href={urls[i]} target="_blank" rel="noopener noreferrer" className="font-semibold text-emerald-900 dark:text-yellow-400 underline underline-offset-4 decoration-dore">{label}</a>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          ))}

          <p className="pt-8 border-t border-stone-300 dark:border-stone-700 text-sm text-stone-600 dark:text-stone-400">{t('arrival.note')}</p>
        </div>
      </div>
    </div>
  );
}
