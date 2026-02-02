import React from 'react';

export default function FeatureCard({ icon, title, desc }) {
  return (
    <div className="group p-8 rounded-2xl bg-stone-50 hover:bg-white border border-stone-100 hover:border-emerald-100 transition-all duration-300 hover:shadow-xl hover:shadow-emerald-900/5 cursor-default">
      <div className="w-14 h-14 bg-white rounded-xl flex items-center justify-center text-emerald-900 mb-6 shadow-sm group-hover:bg-emerald-900 group-hover:text-yellow-500 transition-colors duration-300 border border-stone-100">
        {icon}
      </div>
      <h3 className="text-xl font-bold text-stone-800 mb-3 group-hover:text-emerald-900 transition-colors">{title}</h3>
      <p className="text-stone-500 leading-relaxed">{desc}</p>
    </div>
  );
}