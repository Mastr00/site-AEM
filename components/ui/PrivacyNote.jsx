import React from 'react';
import { useLanguage } from '../../src/contexts/LanguageContext';

/** Information RGPD sous un formulaire. Nouvel onglet : la saisie en cours n'est pas perdue. */
export default function PrivacyNote({ text, className = 'text-stone-600 dark:text-stone-400' }) {
  const { t } = useLanguage();
  return (
    <p className={`text-xs leading-relaxed ${className}`}>
      {text}{' '}
      <a href="/legal#donnees" target="_blank" rel="noopener" className="underline underline-offset-2">{t('legal.moreLink')}</a>
    </p>
  );
}
