import React, { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';
import LanguageSelector from '../../src/components/LanguageSelector';
import { useLanguage } from '../../src/contexts/LanguageContext';

export default function Navbar({ currentPage, navigate }) {
  const { t } = useLanguage();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleNav = (target) => {
    navigate(target);
    setIsMenuOpen(false);
  };

  return (
    <nav className={`fixed top-0 w-full z-50 transition-all duration-300 ${scrolled ? 'bg-white/90 backdrop-blur-md shadow-lg py-3' : 'bg-transparent py-5'}`}>
      <div className="container mx-auto px-4 md:px-8 flex justify-between items-center">

        {/* Logo - Responsive sizes */}
        <div className="cursor-pointer group" onClick={() => handleNav('home')}>
          <img
            src="/assets/logo.jpeg"
            alt="AEM Logo"
            className="h-12 md:h-16 lg:h-20 w-auto object-contain border-2 border-dore shadow-md group-hover:scale-105 transition-transform rounded-lg"
          />
        </div>

        <div className="hidden md:flex items-center gap-8">
          {[
            { label: t('nav.home'), id: 'home' },
            { label: t('nav.about'), id: 'about' },
            { label: t('nav.events'), id: 'events' },
            { label: t('nav.contact'), id: 'contact' }
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => handleNav(item.id)}
              className={`relative text-sm font-semibold tracking-wide uppercase transition-colors duration-300 hover:text-red-700 ${currentPage === item.id ? 'text-emerald-900' : 'text-stone-600'}`}
            >
              {item.label}
              {currentPage === item.id && (
                <span className="absolute -bottom-2 left-0 w-full h-0.5 bg-yellow-600 rounded-full animate-pulse" />
              )}
            </button>
          ))}

          {/* Language Selector */}
          <LanguageSelector />
          <button
            onClick={() => window.open('https://docs.google.com/forms/d/e/1FAIpQLScdTRFW0oBNmDEaZOEh8J2pvjY1rArNNeHYDXfzxeH8geGRaw/viewform?usp=publish-editor', '_blank')}
            className="bg-red-700 hover:bg-red-800 text-white px-6 py-2 rounded-full font-medium transition-all shadow-lg hover:-translate-y-0.5"
          >
            {t('nav.join')}
          </button>
        </div>

        {/* Mobile Menu Button */}
        <button className="md:hidden text-emerald-900" onClick={() => setIsMenuOpen(!isMenuOpen)}>
          {isMenuOpen ? <X size={28} /> : <Menu size={28} />}
        </button>
      </div>

      {/* Mobile Menu Overlay */}
      {isMenuOpen && (
        <div className="absolute top-full left-0 w-full bg-white shadow-xl border-t border-stone-100 flex flex-col p-4 md:hidden animate-in slide-in-from-top-5 duration-300">
          {/* Items identiques au desktop adaptés pour mobile */}
          <button onClick={() => handleNav('home')} className="py-3 text-left border-b border-stone-100 font-medium">{t('nav.home')}</button>
          <button onClick={() => handleNav('about')} className="py-3 text-left border-b border-stone-100 font-medium">{t('nav.about')}</button>
          <button onClick={() => handleNav('events')} className="py-3 text-left border-b border-stone-100 font-medium">{t('nav.events')}</button>
          <button onClick={() => handleNav('contact')} className="py-3 text-left font-medium">{t('nav.contact')}</button>
        </div>
      )}
    </nav>
  );
}