import React, { useEffect } from 'react';
import { Loader2, X } from 'lucide-react';
import { Khatam } from '../ui/GeoIcons';

export function Loading() {
  return <div className="flex justify-center py-20 text-stone-500"><Loader2 size={32} className="animate-spin" /></div>;
}

export function Empty({ children }) {
  return (
    <div className="text-center py-16 px-4 rounded-lg border border-dashed border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300">
      <Khatam size={28} className="mx-auto mb-4 text-dore" />
      {children}
    </div>
  );
}

export function Title({ children, sub, action }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
      <div>
        <h2 className="text-2xl font-serif font-bold text-emerald-900 dark:text-yellow-400">{children}</h2>
        {sub && <p className="text-sm text-stone-600 dark:text-stone-300 mt-1 max-w-2xl">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center md:p-4 bg-black/60" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className="bg-white dark:bg-stone-800 rounded-t-lg md:rounded-lg w-full max-w-xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-stone-800 border-b border-stone-200 dark:border-stone-700 px-6 py-4 flex items-center justify-between gap-4">
          <h2 className="font-serif text-xl font-bold text-emerald-900 dark:text-yellow-400">{title}</h2>
          <button onClick={onClose} aria-label="Fermer" className="p-2 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-700"><X size={20} /></button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function LabeledField({ label, children }) {
  return (
    <label className="block">
      <span className="block text-sm font-semibold text-stone-700 dark:text-stone-200 mb-1.5">{label}</span>
      {children}
    </label>
  );
}

export const listCls = 'rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 divide-y divide-stone-200 dark:divide-stone-700';
