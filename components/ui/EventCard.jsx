import React from 'react';
import { Calendar, MapPin, ChevronRight } from 'lucide-react';

export default function EventCard({ date, title, location, imageColor, tag }) {
  return (
    <div className="bg-white rounded-2xl overflow-hidden border border-stone-100 hover:shadow-xl transition-all duration-300 group cursor-pointer">
        <div className={`h-48 ${imageColor} relative overflow-hidden`}>
            <div className="absolute inset-0 bg-stone-900/5 group-hover:bg-stone-900/0 transition-colors"></div>
            <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider text-stone-800">
                {tag}
            </div>
        </div>
        <div className="p-6">
            <div className="flex items-center gap-2 mb-3">
                <Calendar size={16} className="text-red-600" />
                <span className="text-red-600 font-bold text-sm">{date}</span>
            </div>
            <h3 className="text-xl font-bold text-stone-800 mb-2 group-hover:text-emerald-900 transition-colors">{title}</h3>
            <div className="flex items-center gap-2 text-stone-500 text-sm">
                <MapPin size={14} />
                <span>{location}</span>
            </div>
            <div className="mt-6 pt-6 border-t border-stone-100 flex justify-between items-center">
                <span className="text-sm font-semibold text-emerald-900">Voir détails</span>
                <div className="w-8 h-8 rounded-full bg-stone-50 flex items-center justify-center group-hover:bg-emerald-900 group-hover:text-white transition-all">
                    <ChevronRight size={16} />
                </div>
            </div>
        </div>
    </div>
  );
}
