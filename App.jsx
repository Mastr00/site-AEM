import React, { useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { LanguageProvider } from './src/contexts/LanguageContext';
import { ThemeProvider } from './src/contexts/ThemeContext';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import BottomNav from './components/layout/BottomNav';
import Home from './pages/Home';
import About from './pages/About';
import Events from './pages/Events';
import Contact from './pages/Contact';
import Legal from './pages/Legal';
import Join from './pages/Join';

export default function App() {
  const [currentPage, setCurrentPage] = useState('home');

  const navigate = (page) => {
    setCurrentPage(page);
    window.scrollTo(0, 0);
  };

  return (
    <ThemeProvider>
      <LanguageProvider>
        <div className="min-h-screen bg-stone-50 dark:bg-stone-900 text-stone-800 dark:text-stone-100 font-sans selection:bg-emerald-900 selection:text-white has-bottom-nav">
          <Navbar currentPage={currentPage} navigate={navigate} />

          <main className="pt-20">
            {currentPage === 'home' && <Home navigate={navigate} />}
            {currentPage === 'about' && <About />}
            {currentPage === 'events' && <Events />}
            {currentPage === 'contact' && <Contact />}
            {currentPage === 'legal' && <Legal />}
            {currentPage === 'join' && <Join navigate={navigate} />}
          </main>

          <Footer navigate={navigate} />
          <BottomNav currentPage={currentPage} navigate={navigate} />
          <Analytics />
          <SpeedInsights />
        </div>
      </LanguageProvider>
    </ThemeProvider>
  );
}
