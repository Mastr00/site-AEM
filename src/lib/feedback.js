/**
 * Micro-interactions : haptic feedback.
 *
 * — Haptic : petite vibration (8-30ms) sur les actions importantes.
 *   iOS Safari ignore (pas d'API native web), Android + Chromium l'honorent.
 *   Respecte toujours `prefers-reduced-motion` : les gens qui détestent les
 *   animations détestent aussi les vibrations.
 */

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* -------------------------------------------------------------- */
/*  HAPTIC                                                        */
/* -------------------------------------------------------------- */

const HAPTIC_PATTERNS = {
  tap: 8,         // clic léger (bouton de navigation)
  select: 15,     // sélection confirmée (checkbox, toggle)
  success: [20, 50, 30], // succès (submit OK)
  error: [40, 30, 40, 30, 40], // erreur (vibration staccato)
};

// Chrome bloque navigator.vibrate() tant que l'utilisateur n'a pas interagi
// avec la page (user activation requirement) — sinon il crache un warning
// "Blocked call to navigator.vibrate because user hasn't tapped...". On gate
// donc les vibrations derrière un flag qui passe à true au premier click/touch.
let userHasInteracted = false;
if (typeof window !== 'undefined') {
  const markInteracted = () => {
    userHasInteracted = true;
    window.removeEventListener('pointerdown', markInteracted);
    window.removeEventListener('keydown', markInteracted);
    window.removeEventListener('touchstart', markInteracted);
  };
  window.addEventListener('pointerdown', markInteracted, { once: true, passive: true });
  window.addEventListener('keydown', markInteracted, { once: true, passive: true });
  window.addEventListener('touchstart', markInteracted, { once: true, passive: true });
}

/**
 * Déclenche une vibration mobile. Noop si le navigateur ne supporte pas,
 * si l'utilisateur préfère les animations réduites, si on est en SSR, ou
 * si l'utilisateur n'a pas encore interagi avec la page (Chrome l'exige).
 */
export function haptic(type = 'tap') {
  if (typeof navigator === 'undefined') return;
  if (!('vibrate' in navigator)) return;
  if (prefersReducedMotion()) return;
  if (!userHasInteracted) return;
  const pattern = HAPTIC_PATTERNS[type] ?? type;
  try {
    navigator.vibrate(pattern);
  } catch {
    /* certains navigateurs renvoient false, d'autres throw → ignore */
  }
}
