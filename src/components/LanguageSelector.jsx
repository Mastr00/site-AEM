import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';

const LANGUAGES = [
    { code: 'fr', label: 'FR', name: 'Français' },
    { code: 'en', label: 'EN', name: 'English' },
    { code: 'ar', label: 'ع', name: 'العربية' },
];

/** Trois langues, visibles d'emblée. Hérite de la couleur du parent. */
export default function LanguageSelector() {
    const { language, setLanguage } = useLanguage();

    return (
        <div className="flex items-center">
            {LANGUAGES.map(({ code, label, name }) => (
                <button
                    key={code}
                    onClick={() => setLanguage(code)}
                    aria-label={name}
                    aria-pressed={language === code}
                    className={`min-w-[32px] h-10 px-1.5 text-sm transition-opacity ${language === code ? 'font-bold' : 'opacity-60 hover:opacity-100'}`}
                >
                    {label}
                </button>
            ))}
        </div>
    );
}
