import React, { useEffect, useState, useCallback } from 'react';
import { ArrowUp } from 'lucide-react';

/**
 * Bouton flottant "Retour en haut" — apparaît après 400px de scroll.
 *
 * Conforme aux bonnes pratiques UX :
 *  - position absolue bas-droite, au-dessus de BottomNav mobile (bottom-20)
 *  - animation fade+slide discrète
 *  - scroll "smooth" mais respecte `prefers-reduced-motion`
 *  - aria-label propre + focus ring visible
 *  - tap target ≥ 44px (mobile)
 */
export default function BackToTop({
  threshold = 400,
  ariaLabel = 'Retour en haut de la page',
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > threshold);
    // Initialiser au montage (cas où la page est déjà scrollée)
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [threshold]);

  const scrollToTop = useCallback(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
    // Vibration subtile sur mobile (iOS ignore, Android OK)
    if ('vibrate' in navigator) navigator.vibrate(8);
  }, []);

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label={ariaLabel}
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
      className={[
        'fixed right-4 bottom-20 md:bottom-6 z-40',
        'w-12 h-12 rounded-full',
        'bg-emerald-900 hover:bg-emerald-800 dark:bg-yellow-500 dark:hover:bg-yellow-400',
        'text-white dark:text-emerald-950',
        'shadow-lg shadow-emerald-900/30 dark:shadow-yellow-500/30',
        'flex items-center justify-center',
        'transition-all duration-300 ease-out',
        'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-yellow-500/50',
        'active:scale-90',
        visible
          ? 'opacity-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 translate-y-4 pointer-events-none',
      ].join(' ')}
    >
      <ArrowUp size={22} strokeWidth={2.5} />
    </button>
  );
}
