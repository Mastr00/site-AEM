import React from 'react';

export default function ZelligeDivider({ className = '' }) {
  return (
    <div className={`flex items-center gap-4 my-10 ${className}`}>
      <div className="flex-1 h-px bg-gradient-to-r from-transparent via-yellow-600/40 to-transparent"></div>
      <svg width="40" height="40" viewBox="0 0 40 40" className="text-yellow-600 flex-shrink-0" aria-hidden="true">
        <g fill="currentColor" opacity="0.8">
          <path d="M20 2 L23 12 L33 12 L25.5 18.5 L28.5 28.5 L20 22 L11.5 28.5 L14.5 18.5 L7 12 L17 12 Z" />
        </g>
        <g fill="none" stroke="currentColor" strokeWidth="1" opacity="0.5">
          <path d="M20 6 L20 34 M6 20 L34 20 M10 10 L30 30 M30 10 L10 30" />
          <circle cx="20" cy="20" r="15" />
        </g>
      </svg>
      <div className="flex-1 h-px bg-gradient-to-r from-transparent via-yellow-600/40 to-transparent"></div>
    </div>
  );
}
