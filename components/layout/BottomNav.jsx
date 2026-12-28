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

  const joinActive = currentPage === 'join';

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-stone-900 border-t border-stone-200 dark:border-stone-700">
      <div className="flex items-center justify-around px-2 py-2 safe-area-inset">
        {items.map(({ id, icon: Icon, label }) => {
          const active = currentPage === id || (id === 'events' && currentPage === 'event');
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
              <Icon size={22} strokeWidth={active ? 2.5 : 2} />
              <span className={`text-[10px] font-semibold ${active ? 'text-emerald-900 dark:text-yellow-400' : ''}`}>
                {label}
              </span>
            </button>
          );
        })}
        <button
          onClick={() => navigate('join')}
          aria-current={joinActive ? 'page' : undefined}
          className={`flex flex-col items-center gap-1 px-4 py-2 rounded-md text-white transition-colors ${
            joinActive
              ? 'bg-red-800'
              : 'bg-red-700 hover:bg-red-800'
          }`}
        >
          <UserPlus size={22} strokeWidth={2.5} />
          <span className="text-[10px] font-semibold">{t('nav.join')}</span>
        </button>
      </div>
    </nav>
  );
}
