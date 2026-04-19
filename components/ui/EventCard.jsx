import React from 'react';
import { Calendar, MapPin, ChevronRight } from 'lucide-react';
import { useLanguage } from '../../src/contexts/LanguageContext';

export default function EventCard({ date, title, location, imageColor, image, tag, onClick }) {
  const { t } = useLanguage();
  return (
    <div onClick={onClick} className="bg-white dark:bg-stone-800 rounded-2xl overflow-hidden border border-stone-100 dark:border-stone-700 hover:shadow-xl transition-all duration-300 group cursor-pointer flex flex-col h-[100%]">
        <div className={`h-48 ${imageColor || 'bg-stone-100 dark:bg-stone-700'} relative overflow-hidden bg-center bg-contain bg-no-repeat`} style={image ? { backgroundImage: `url(${image})` } : {}}>
            <div className="absolute inset-0 bg-stone-900/5 group-hover:bg-stone-900/0 transition-colors"></div>
            <div className="absolute top-4 left-4 bg-white/90 dark:bg-stone-900/80 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider text-stone-800 dark:text-stone-100">
                {tag}
            </div>
        </div>
        <div className="p-6 flex-1 flex flex-col">
            <div className="flex items-center gap-2 mb-3">
                <Calendar size={16} className="text-red-600 dark:text-red-400" />
                <span className="text-red-600 dark:text-red-400 font-bold text-sm">{date}</span>
            </div>
            <h3 className="text-xl font-bold text-stone-800 dark:text-stone-100 mb-2 group-hover:text-emerald-900 dark:group-hover:text-yellow-400 transition-colors">{title}</h3>
            <div className="flex items-center gap-2 text-stone-500 dark:text-stone-400 text-sm mb-4">
                <MapPin size={14} />
                <span>{location}</span>
            </div>
            <div className="mt-auto pt-6 border-t border-stone-100 dark:border-stone-700 flex justify-between items-center">
                <span className="text-sm font-semibold text-emerald-900 dark:text-yellow-400">{t('events.viewDetails')}</span>
                <div className="w-8 h-8 rounded-full bg-stone-50 dark:bg-stone-700 flex items-center justify-center group-hover:bg-emerald-900 group-hover:text-white transition-all">
                    <ChevronRight size={16} />
                </div>
            </div>
        </div>
    </div>
  );
}
