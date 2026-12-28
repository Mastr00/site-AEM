import React from 'react';

/** En-tête commun à toutes les pages intérieures. */
export default function PageHeader({ title, subtitle }) {
  return (
    <header className="mb-10 md:mb-14">
      <h1 className="text-4xl md:text-5xl font-serif font-bold text-emerald-900">
        {/* « Nice-PACA » ne se coupe pas en fin de ligne */}
        {title.split(/(Nice-PACA)/).map((part, i) => (i % 2 ? <span key={i} className="whitespace-nowrap">{part}</span> : part))}
      </h1>
      {subtitle && (
        <p className="mt-4 text-lg text-stone-600 dark:text-stone-300 max-w-2xl leading-relaxed">{subtitle}</p>
      )}
    </header>
  );
}
