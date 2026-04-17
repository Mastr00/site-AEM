import React from 'react';

/**
 * Zellige divider — authentic Moroccan khatem (8-point star / Seal of Solomon)
 * built from two overlapping squares rotated 45°, framed with concentric geometry.
 */
export default function ZelligeDivider({ className = '' }) {
  return (
    <div className={`flex items-center justify-center gap-6 my-12 ${className}`}>
      <div className="flex-1 h-px bg-gradient-to-r from-transparent via-yellow-600/50 to-yellow-600/20"></div>

      <svg
        width="44"
        height="44"
        viewBox="0 0 44 44"
        className="text-yellow-600 flex-shrink-0"
        aria-hidden="true"
      >
        {/* Outer circle */}
        <circle cx="22" cy="22" r="20" fill="none" stroke="currentColor" strokeWidth="0.6" opacity="0.35" />
        {/* Two overlapping squares = 8-point Khatem */}
        <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
          <rect x="8" y="8" width="28" height="28" />
          <rect x="8" y="8" width="28" height="28" transform="rotate(45 22 22)" />
        </g>
        {/* Center dot */}
        <circle cx="22" cy="22" r="2" fill="currentColor" />
      </svg>

      <div className="flex-1 h-px bg-gradient-to-r from-yellow-600/20 via-yellow-600/50 to-transparent"></div>
    </div>
  );
}
