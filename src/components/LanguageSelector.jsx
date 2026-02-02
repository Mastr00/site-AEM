import React from 'react';
import { Globe } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export default function LanguageSelector() {
    const { language, setLanguage } = useLanguage();

    const languages = [
        { code: 'fr', label: 'FR', flag: '🇫🇷', name: 'Français' },
        { code: 'ar', label: 'ع', flag: '🇲🇦', name: 'العربية' },
        { code: 'en', label: 'EN', flag: '🇬🇧', name: 'English' }
    ];

    return (
        <div className="relative group">
            {/* Current Language Button */}
            <button
                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-stone-100 hover:bg-stone-200 transition-all"
                aria-label="Select language"
            >
                <Globe size={18} />
                <span className="font-semibold">{languages.find(l => l.code === language)?.label}</span>
            </button>

            {/* Dropdown */}
            <div className="absolute right-0 mt-2 w-40 bg-white rounded-lg shadow-xl border border-stone-200 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                {languages.map(lang => (
                    <button
                        key={lang.code}
                        onClick={() => setLanguage(lang.code)}
                        className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-stone-50 transition-colors first:rounded-t-lg last:rounded-b-lg ${language === lang.code ? 'bg-emerald-50 text-emerald-900 font-semibold' : 'text-stone-700'
                            }`}
                    >
                        <span className="text-xl">{lang.flag}</span>
                        <span>{lang.name}</span>
                    </button>
                ))}
            </div>
        </div>
    );
}
