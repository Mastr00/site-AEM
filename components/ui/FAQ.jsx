import React from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { useLanguage } from '../../src/contexts/LanguageContext';

export default function FAQ() {
  const { t } = useLanguage();

  const items = [
    { q: t('faq.q1'), a: t('faq.a1') },
    { q: t('faq.q2'), a: t('faq.a2') },
    { q: t('faq.q3'), a: t('faq.a3') },
    { q: t('faq.q4'), a: t('faq.a4') },
    { q: t('faq.q5'), a: t('faq.a5') },
  ];

  return (
    <details className="group mt-16 mb-8">
      <summary className="cursor-pointer flex items-center justify-between gap-3 py-4 px-5 rounded-xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 hover:border-yellow-600/40 transition-colors list-none [&::-webkit-details-marker]:hidden">
        <div className="flex items-center gap-3">
          <HelpCircle size={20} className="text-yellow-600" />
          <span className="font-semibold text-stone-700 dark:text-stone-200 text-sm">{t('faq.title')}</span>
        </div>
        <ChevronDown size={18} className="text-stone-500 transition-transform group-open:rotate-180" />
      </summary>
      <div className="mt-4 space-y-2 animate-fade-in">
        {items.map((item, idx) => (
          <details key={idx} className="faq-item bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg overflow-hidden group/item">
            <summary className="flex items-center justify-between gap-4 p-4 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors">
              <span className="text-sm font-medium text-stone-800 dark:text-stone-100">{item.q}</span>
              <ChevronDown size={16} className="faq-chevron text-stone-400 flex-shrink-0" />
            </summary>
            <div className="px-4 pb-4 text-sm text-stone-600 dark:text-stone-300 leading-relaxed border-t border-stone-100 dark:border-stone-700 pt-3">
              {item.a}
            </div>
          </details>
        ))}
      </div>
    </details>
  );
}
