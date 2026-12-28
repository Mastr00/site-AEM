import React from 'react';

/** Un pilier de l'association : une ligne, pas une carte. */
export default function FeatureCard({ icon, title, desc }) {
  return (
    <div className="grid grid-cols-[48px_1fr] md:grid-cols-[48px_1fr_2fr] gap-x-6 md:gap-x-10 gap-y-2 md:items-center py-8 border-t border-stone-300 dark:border-stone-700">
      <div className="text-emerald-900 row-span-2 md:row-span-1">{icon}</div>
      <h3 className="text-2xl font-bold text-emerald-900">{title}</h3>
      <p className="text-stone-600 dark:text-stone-300 leading-relaxed">{desc}</p>
    </div>
  );
}
