import React from 'react';

/**
 * Icônes géométriques à plat, construites sur la grille du zellige
 * (carrés, octogones, étoile à 8 branches). Deux aplats maximum par icône :
 * `currentColor` + doré.
 */
export const KHATAM =
  '23,12 19.78,15.22 19.78,19.78 15.22,19.78 12,23 8.78,19.78 4.22,19.78 4.22,15.22 1,12 4.22,8.78 4.22,4.22 8.78,4.22 12,1 15.22,4.22 19.78,4.22 19.78,8.78';

const GOLD = '#D4AF37';

function Svg({ size = 48, viewBox = '0 0 48 48', className = '', children }) {
  return (
    <svg width={size} height={size} viewBox={viewBox} className={className} fill="currentColor" aria-hidden="true">
      {children}
    </svg>
  );
}

/** Étoile à 8 branches pleine. */
export function Khatam({ size = 12, className }) {
  return (
    <Svg size={size} viewBox="0 0 24 24" className={className}>
      <polygon points={KHATAM} />
    </Svg>
  );
}

/** Porte : l'accueil, l'accompagnement. */
export function DoorIcon(props) {
  return (
    <Svg {...props}>
      <path d="M4 4h40v40H34V24L24 14 14 24v20H4z" />
      <path d="M24 20l5 5v19H19V25z" fill={GOLD} />
    </Svg>
  );
}

/** Deux carrés qui se croisent : l'intégration. */
export function LinkIcon(props) {
  return (
    <Svg {...props}>
      <path d="M4 4h26v26H4z" />
      <path d="M18 18h26v26H18z" fill={GOLD} />
      <path d="M18 18h12v12H18z" fill="#C1272D" />
    </Svg>
  );
}

/** Étoile de zellige : la culture. */
export function StarIcon(props) {
  return (
    <Svg {...props}>
      <polygon points={KHATAM} transform="scale(2)" />
      <polygon points={KHATAM} transform="translate(11.5 11.5) scale(1.04)" fill={GOLD} />
    </Svg>
  );
}
