import React, { useState, useEffect } from 'react';
import { Menu, X, Sun, Moon } from 'lucide-react';
import LanguageSelector from '../../src/components/LanguageSelector';
import { useLanguage } from '../../src/contexts/LanguageContext';
import { useTheme } from '../../src/contexts/ThemeContext';
import Logo from '../ui/Logo';

export default function Navbar({ currentPage, navigate }) {
  const { t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = isMenuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isMenuOpen]);

  const handleNav = (target) => {
    navigate(target);
    setIsMenuOpen(false);
  };

  const isCurrent = (id) => currentPage === id || (id === 'events' && currentPage === 'event');

  const openJoin = () => handleNav('join');

  const navItems = [
    { label: t('nav.home'), id: 'home' },
    { label: t('nav.about'), id: 'about' },
    { label: t('nav.events'), id: 'events' },
    { label: t('nav.arrival'), id: 'arrival' },
    { label: t('nav.contact'), id: 'contact' },
  ];

  return (
    <>
      <nav className="fixed top-0 w-full z-50 bg-white dark:bg-stone-900 border-b border-stone-200 dark:border-stone-700">
        <div className="container mx-auto px-4 md:px-8 h-16 md:h-20 flex justify-between items-center">

          <button onClick={() => handleNav('home')} aria-label={t('nav.home')} className="flex-shrink-0">
            <Logo className="h-10 md:h-14" />
          </button>

          <div className="hidden lg:flex items-center gap-5 xl:gap-8 text-stone-700 dark:text-stone-300">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`relative whitespace-nowrap text-base font-medium transition-colors hover:text-red-700 dark:hover:text-yellow-400 ${
                  isCurrent(item.id)
                    ? 'text-emerald-900 dark:text-yellow-400'
                    : 'text-stone-600 dark:text-stone-300'
                }`}
              >
                {item.label}
                {isCurrent(item.id) && (
                  <span className="absolute -bottom-1.5 left-0 w-full h-0.5 bg-dore" />
                )}
              </button>
            ))}

            <LanguageSelector />

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="w-10 h-10 flex items-center justify-center hover:text-red-700 dark:hover:text-yellow-400 transition-colors"
            >
              {theme === 'dark' ? <Moon size={18} /> : <Sun size={18} />}
            </button>

            <button
              onClick={openJoin}
              className="bg-red-700 hover:bg-red-800 text-white px-5 py-2.5 rounded-md font-medium transition-colors"
            >
              {t('nav.join')}
            </button>
          </div>

          {/* Mobile buttons */}
          <div className="flex lg:hidden items-center gap-2">
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="w-10 h-10 flex items-center justify-center text-stone-700 dark:text-stone-300"
            >
              {theme === 'dark' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <button
              className="text-emerald-900 dark:text-stone-300 w-10 h-10 flex items-center justify-center"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              aria-label="Menu"
            >
              {isMenuOpen ? <X size={28} /> : <Menu size={28} />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Menu - Fullscreen */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden mobile-menu-fullscreen">
          <div className="absolute inset-0 bg-emerald-900" />
          <div className="absolute inset-0 zellige text-dore opacity-10" />
          <div className="relative flex flex-col h-full items-center justify-center px-6 pt-16">
            <nav className="flex flex-col gap-2 w-full max-w-sm">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleNav(item.id)}
                  className={`py-4 px-6 text-start font-serif text-2xl font-bold border-b border-white/15 transition-colors ${
                    isCurrent(item.id)
                      ? 'text-yellow-400'
                      : 'text-white hover:text-yellow-400'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              <button
                onClick={() => handleNav('legal')}
                className="mt-4 py-3 px-6 text-start text-sm text-white/70 hover:text-yellow-300 transition-colors"
              >
                {t('nav.legal')}
              </button>
            </nav>
            <button
              onClick={() => { openJoin(); setIsMenuOpen(false); }}
              className="mt-8 px-10 py-4 bg-red-700 hover:bg-red-800 text-white rounded-md font-bold"
            >
              {t('nav.join')}
            </button>
            <div className="mt-8 text-white">
              <LanguageSelector />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
