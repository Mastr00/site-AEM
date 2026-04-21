/**
 * Micro-interactions : haptic feedback + confetti maison.
 *
 * — Haptic : petite vibration (8-30ms) sur les actions importantes.
 *   iOS Safari ignore (pas d'API native web), Android + Chromium l'honorent.
 *   Respecte toujours `prefers-reduced-motion` : les gens qui détestent les
 *   animations détestent aussi les vibrations.
 *
 * — Confetti : solution maison en Canvas 2D, zéro dépendance, ~2 KB.
 *   Particules en couleurs du site (vert, rouge, jaune marocains) qui
 *   tombent avec rotation + ease-out. Dure 2.5s et se nettoie toute seule.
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

/* -------------------------------------------------------------- */
/*  CONFETTI                                                      */
/* -------------------------------------------------------------- */

const CONFETTI_COLORS = [
  '#064e3b', // emerald-900 (vert marocain)
  '#059669', // emerald-600
  '#dc2626', // red-600 (rouge marocain)
  '#fbbf24', // yellow-400 (doré)
  '#f59e0b', // amber-500
  '#ffffff', // pour le contraste
];

/**
 * Lance une salve de confetti plein écran, 2.5s, 120 particules.
 * Zéro dépendance — pur Canvas 2D.
 *
 * @param {Object} opts
 * @param {number} opts.count - nombre de particules (défaut 120)
 * @param {number} opts.duration - durée en ms (défaut 2500)
 * @param {{x: number, y: number}} opts.origin - point de départ normalisé [0..1]
 */
export function confetti({ count = 120, duration = 2500, origin } = {}) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (prefersReducedMotion()) return;

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = [
    'position:fixed',
    'inset:0',
    'width:100%',
    'height:100%',
    'pointer-events:none',
    'z-index:9999',
  ].join(';');
  document.body.appendChild(canvas);

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = window.innerWidth;
  const H = window.innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  // Origine : point de départ des particules. Par défaut, centre haut.
  const ox = (origin?.x ?? 0.5) * W;
  const oy = (origin?.y ?? 0.25) * H;

  const particles = Array.from({ length: count }, () => ({
    x: ox + (Math.random() - 0.5) * 80,
    y: oy + (Math.random() - 0.5) * 40,
    vx: (Math.random() - 0.5) * 14,
    vy: -Math.random() * 12 - 4, // éjectées vers le haut
    g: 0.35, // gravité
    size: 4 + Math.random() * 6,
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 0.25,
    color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
    shape: Math.random() > 0.5 ? 'rect' : 'circle',
    life: 1,
  }));

  const start = performance.now();
  let rafId;

  const frame = (now) => {
    const elapsed = now - start;
    const progress = elapsed / duration;

    ctx.clearRect(0, 0, W, H);

    particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.g;
      p.vx *= 0.99;
      p.rot += p.vrot;
      p.life = 1 - progress;

      if (p.life <= 0) return;

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.5));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'rect') {
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.55);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    if (progress < 1) {
      rafId = requestAnimationFrame(frame);
    } else {
      cancelAnimationFrame(rafId);
      canvas.remove();
    }
  };

  rafId = requestAnimationFrame(frame);
}

/* -------------------------------------------------------------- */
/*  SUCCESS : combo haptic + confetti                             */
/* -------------------------------------------------------------- */

/**
 * Célébration complète pour les événements "mission accomplie" :
 * formulaire envoyé, newsletter confirmée, etc.
 */
export function celebrate(opts) {
  haptic('success');
  confetti(opts);
}
