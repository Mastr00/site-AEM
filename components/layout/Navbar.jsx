import React, { useState, useEffect } from 'react';
import { Menu, X, Sun, Moon, ArrowRight } from 'lucide-react';
import LanguageSelector from '../../src/components/LanguageSelector';
import { useLanguage } from '../../src/contexts/LanguageContext';
import { useTheme } from '../../src/contexts/ThemeContext';

export default function Navbar({ currentPage, navigate }) {
  const { t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = isMenuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isMenuOpen]);

  const handleNav = (target) => {
    navigate(target);
    setIsMenuOpen(false);
  };

  const openJoin = () =>
    window.open('https://docs.google.com/forms/d/e/1FAIpQLScdTRFW0oBNmDEaZOEh8J2pvjY1rArNNeHYDXfzxeH8geGRaw/viewform?usp=publish-editor', '_blank');

  const navItems = [
    { label: t('nav.home'), id: 'home' },
    { label: t('nav.about'), id: 'about' },
    { label: t('nav.events'), id: 'events' },
    { label: t('nav.contact'), id: 'contact' },
  ];

  return (
    <>
      <nav className={`fixed top-0 w-full z-50 transition-all duration-300 ${scrolled ? 'bg-white/90 dark:bg-stone-900/90 backdrop-blur-md shadow-lg py-3' : 'bg-transparent py-5'}`}>
        <div className="container mx-auto px-4 md:px-8 flex justify-between items-center">

          <div className="cursor-pointer group" onClick={() => handleNav('home')}>
            <img
              src="/assets/logo.jpeg"
              alt="AEM Logo"
              className="h-12 md:h-16 lg:h-20 w-auto object-contain border-2 border-dore shadow-md group-hover:scale-105 transition-transform rounded-lg press"
            />
          </div>

          <div className="hidden md:flex items-center gap-6 lg:gap-8">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`relative text-sm font-semibold tracking-wide uppercase transition-colors duration-300 hover:text-red-700 dark:hover:text-yellow-400 ${
                  currentPage === item.id
                    ? 'text-emerald-900 dark:text-yellow-400'
                    : 'text-stone-600 dark:text-stone-300'
                }`}
              >
                {item.label}
                {currentPage === item.id && (
                  <span className="absolute -bottom-2 left-0 w-full h-0.5 bg-yellow-600 rounded-full animate-pulse" />
                )}
              </button>
            ))}

            <LanguageSelector />

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="relative w-10 h-10 rounded-full flex items-center justify-center bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-yellow-400 hover:scale-110 transition-all press shadow-sm"
            >
              <Sun size={18} className={`absolute transition-all ${theme === 'dark' ? 'opacity-0 rotate-90 scale-0' : 'opacity-100 rotate-0 scale-100'}`} />
              <Moon size={18} className={`absolute transition-all ${theme === 'dark' ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 -rotate-90 scale-0'}`} />
            </button>

            <button
              onClick={openJoin}
              className="bg-red-700 hover:bg-red-800 text-white px-6 py-2 rounded-full font-medium transition-all shadow-lg hover:-translate-y-0.5 press"
            >
              {t('nav.join')}
            </button>
          </div>

          {/* Mobile buttons */}
          <div className="flex md:hidden items-center gap-2">
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="w-10 h-10 rounded-full flex items-center justify-center bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-yellow-400 press"
            >
              {theme === 'dark' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <button
              className="text-emerald-900 dark:text-yellow-400 press w-10 h-10 flex items-center justify-center"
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
        <div className="fixed inset-0 z-40 md:hidden mobile-menu-fullscreen">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-900 via-emerald-800 to-red-900"></div>
          <div
            className="absolute inset-0 opacity-20 pointer-events-none"
            style={{
              backgroundImage:
                'radial-gradient(circle at 25% 25%, #fbbf24 1.5px, transparent 1.5px), radial-gradient(circle at 75% 75%, #fbbf24 1.5px, transparent 1.5px)',
              backgroundSize: '40px 40px',
            }}
          ></div>
          <div className="relative flex flex-col h-full items-center justify-center px-6">
            <img
              src="/assets/logo.jpeg"
              alt="AEM Logo"
              className="h-24 w-auto rounded-2xl border-2 border-yellow-500 shadow-2xl mb-12"
            />
            <nav className="flex flex-col gap-2 w-full max-w-sm">
              {navItems.map((item, idx) => (
                <button
                  key={item.id}
                  onClick={() => handleNav(item.id)}
                  className={`py-4 px-6 text-left font-serif text-2xl font-bold rounded-xl transition-all press ${
                    currentPage === item.id
                      ? 'bg-yellow-500 text-emerald-900'
                      : 'text-white hover:bg-white/10'
                  }`}
                  style={{ animation: `slide-up 0.5s ease-out ${idx * 0.08}s both` }}
                >
                  <span className="inline-flex items-center gap-3">
                    {item.label}
                    {currentPage === item.id && <ArrowRight size={20} />}
                  </span>
                </button>
              ))}
              <button
                onClick={() => handleNav('legal')}
                className="mt-4 py-3 px-6 text-left text-sm text-white/70 hover:text-yellow-300 transition-colors"
              >
                {t('nav.legal')}
              </button>
            </nav>
            <button
              onClick={() => { openJoin(); setIsMenuOpen(false); }}
              className="mt-10 px-10 py-4 bg-red-600 hover:bg-red-700 text-white rounded-full font-bold shadow-2xl press flex items-center gap-2"
            >
              {t('nav.join')} <ArrowRight size={20} />
            </button>
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2">
              <LanguageSelector />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
