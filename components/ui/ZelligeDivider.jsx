import React from 'react';
import { Khatam } from './GeoIcons';

/** Séparateur : un filet et une étoile de zellige. */
export default function ZelligeDivider({ className = '' }) {
  return (
    <div className={`flex items-center gap-4 my-12 ${className}`} aria-hidden="true">
      <div className="flex-1 h-px bg-stone-200 dark:bg-stone-700" />
      <Khatam size={20} className="text-dore flex-shrink-0" />
      <div className="flex-1 h-px bg-stone-200 dark:bg-stone-700" />
    </div>
  );
}
