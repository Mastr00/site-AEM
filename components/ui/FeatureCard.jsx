import React from 'react';

export default function FeatureCard({ icon, title, desc }) {
  return (
    <div className="group p-8 rounded-2xl bg-stone-50 dark:bg-stone-800 hover:bg-white dark:hover:bg-stone-700 border border-stone-100 dark:border-stone-700 hover:border-emerald-100 dark:hover:border-emerald-800 transition-all duration-300 hover:shadow-xl hover:shadow-emerald-900/5 cursor-default">
      <div className="w-14 h-14 bg-white dark:bg-stone-900 rounded-xl flex items-center justify-center text-emerald-900 dark:text-yellow-400 mb-6 shadow-sm group-hover:bg-emerald-900 group-hover:text-yellow-500 transition-colors duration-300 border border-stone-100 dark:border-stone-700">
        {icon}
      </div>
      <h3 className="text-xl font-bold text-stone-800 dark:text-stone-100 mb-3 group-hover:text-emerald-900 dark:group-hover:text-yellow-400 transition-colors">{title}</h3>
      <p className="text-stone-500 dark:text-stone-400 leading-relaxed">{desc}</p>
    </div>
  );
}
