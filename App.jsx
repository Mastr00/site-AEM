import React, { useState, useEffect, Suspense, lazy } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { filterAudience } from './src/lib/privacy';
import { LanguageProvider } from './src/contexts/LanguageContext';
import { ThemeProvider } from './src/contexts/ThemeContext';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import BottomNav from './components/layout/BottomNav';
import BackToTop from './components/ui/BackToTop';
import Home from './pages/Home';
import About from './pages/About';
import Events from './pages/Events';
import EventDetail from './pages/EventDetail';
import Arrival from './pages/Arrival';
import Contact from './pages/Contact';
import Legal from './pages/Legal';
import Join from './pages/Join';
import NotFound from './pages/NotFound';
import NewsletterConfirm from './pages/NewsletterConfirm';
import NewsletterUnsubscribe from './pages/NewsletterUnsubscribe';

// Admin dashboard : lazy-loaded. Ce bundle (realtime Supabase, charts, modals,
// bulk actions, notes history, print CSS) pèse ~250 KB et ne sert qu'aux admins.
// Inutile de le faire télécharger aux visiteurs qui n'iront jamais sur /admin.
const Admin = lazy(() => import('./pages/Admin'));

// Fallback sobre pendant le chunk download (quelques centaines de ms sur 4G).
// Pas de texte "Loading" qui flashe — juste un spinner discret aux couleurs AEM.
const AdminLoading = () => (
  <div className="min-h-screen flex items-center justify-center bg-stone-50 dark:bg-stone-900">
    <div className="w-10 h-10 border-4 border-emerald-900 border-t-yellow-400 rounded-full animate-spin" />
  </div>
);

// --- URL <-> page mapping ---
const PATH_TO_PAGE = {
  '/': 'home',
  '/about': 'about',
  '/events': 'events',
  '/arriver-a-nice': 'arrival',
  '/contact': 'contact',
  '/legal': 'legal',
  '/join': 'join',
  '/admin': 'admin',
  '/newsletter/confirm': 'newsletter-confirm',
  '/newsletter/unsubscribe': 'newsletter-unsubscribe',
};
const PAGE_TO_PATH = Object.fromEntries(
  Object.entries(PATH_TO_PAGE).map(([path, page]) => [page, path])
);

const pathToPage = (pathname) => {
  const clean = pathname.replace(/\/+$/, '') || '/';
  // Unknown path → 'notfound' so the 404 page shows instead of silently
  // redirecting to home (confuses users and breaks analytics).
  if (/^\/events\/[^/]+$/.test(clean)) return 'event';
  return PATH_TO_PAGE[clean] || 'notfound';
};

export default function App() {
  const [currentPage, setCurrentPage] = useState(() =>
    typeof window !== 'undefined' ? pathToPage(window.location.pathname) : 'home'
  );

  // Dernier segment de /events/<slug>, vide sur les autres pages
  const [eventSlug, setEventSlug] = useState(() => window.location.pathname.split('/')[2] || '');

  // Keep state in sync with back/forward browser buttons
  useEffect(() => {
    const onPopState = () => {
      setCurrentPage(pathToPage(window.location.pathname));
      setEventSlug(window.location.pathname.split('/')[2] || '');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (page, slug = '') => {
    const path = page === 'event' ? `/events/${slug}` : PAGE_TO_PATH[page] || '/';
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setCurrentPage(page);
    setEventSlug(slug);
    window.scrollTo(0, 0);
  };

  // Admin has its own layout (no navbar/footer/bottom-nav)
  const isAdmin = currentPage === 'admin';

  return (
    <ThemeProvider>
      <LanguageProvider>
        <div className="relative isolate min-h-screen bg-creme dark:bg-stone-900 text-stone-800 dark:text-stone-100 font-sans selection:bg-emerald-900 selection:text-white has-bottom-nav">
          {!isAdmin && <div className="absolute inset-0 -z-10 zellige-fond text-dore" aria-hidden="true" />}
          {!isAdmin && <Navbar currentPage={currentPage} navigate={navigate} />}

          <main className={isAdmin ? '' : 'pt-16 md:pt-20'}>
            {currentPage === 'home' && <Home navigate={navigate} />}
            {currentPage === 'about' && <About />}
            {currentPage === 'events' && <Events navigate={navigate} />}
            {currentPage === 'event' && <EventDetail key={eventSlug} slug={eventSlug} navigate={navigate} />}
            {currentPage === 'arrival' && <Arrival />}
            {currentPage === 'contact' && <Contact />}
            {currentPage === 'legal' && <Legal />}
            {currentPage === 'join' && <Join navigate={navigate} />}
            {currentPage === 'admin' && (
              <Suspense fallback={<AdminLoading />}>
                <Admin navigate={navigate} />
              </Suspense>
            )}
            {currentPage === 'newsletter-confirm' && <NewsletterConfirm navigate={navigate} />}
            {currentPage === 'newsletter-unsubscribe' && <NewsletterUnsubscribe navigate={navigate} />}
            {currentPage === 'notfound' && <NotFound navigate={navigate} />}
          </main>

          {!isAdmin && <Footer navigate={navigate} />}
          {!isAdmin && <BottomNav currentPage={currentPage} navigate={navigate} />}
          {!isAdmin && <BackToTop />}
          <Analytics beforeSend={filterAudience} />
          <SpeedInsights beforeSend={filterAudience} />
        </div>
      </LanguageProvider>
    </ThemeProvider>
  );
}
