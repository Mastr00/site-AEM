import React from 'react';
import { Home as HomeIcon, Calendar, Mail, UserPlus } from 'lucide-react';
import { useLanguage } from '../../src/contexts/LanguageContext';

export default function BottomNav({ currentPage, navigate }) {
  const { t } = useLanguage();

  const items = [
    { id: 'home', icon: HomeIcon, label: t('nav.home') },
    { id: 'events', icon: Calendar, label: t('nav.events') },
    { id: 'contact', icon: Mail, label: t('nav.contact') },
  ];

  const openJoin = () =>
    window.open(
      'https://docs.google.com/forms/d/e/1FAIpQLScdTRFW0oBNmDEaZOEh8J2pvjY1rArNNeHYDXfzxeH8geGRaw/viewform?usp=publish-editor',
      '_blank'
    );

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-stone-900/95 backdrop-blur-xl border-t border-stone-200 dark:border-stone-700 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
      <div className="flex items-center justify-around px-2 py-2 safe-area-inset">
        {items.map(({ id, icon: Icon, label }) => {
          const active = currentPage === id;
          return (
            <button
              key={id}
              onClick={() => navigate(id)}
              className={`flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-all press ${
                active
                  ? 'text-emerald-900 dark:text-yellow-400'
                  : 'text-stone-500 dark:text-stone-400 hover:text-emerald-900 dark:hover:text-yellow-400'
              }`}
            >
              <div className={`relative ${active ? 'scale-110' : ''} transition-transform`}>
                <Icon size={22} strokeWidth={active ? 2.5 : 2} />
                {active && (
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-red-600"></span>
                )}
              </div>
              <span className={`text-[10px] font-semibold ${active ? 'text-emerald-900 dark:text-yellow-400' : ''}`}>
                {label}
              </span>
            </button>
          );
        })}
        <button
          onClick={openJoin}
          className="flex flex-col items-center gap-1 px-4 py-2 rounded-xl bg-red-700 text-white press -translate-y-2 shadow-lg shadow-red-700/30"
        >
          <UserPlus size={22} strokeWidth={2.5} />
          <span className="text-[10px] font-semibold">{t('nav.join')}</span>
        </button>
      </div>
    </nav>
  );
}
