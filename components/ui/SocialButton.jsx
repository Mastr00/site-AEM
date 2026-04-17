import React from 'react';

export default function SocialButton({ icon, href = "#", label }) {
  const isExternal = href && href !== '#' && /^https?:\/\//i.test(href);
  return (
    <a
      href={href}
      aria-label={label}
      title={label}
      target={isExternal ? '_blank' : undefined}
      rel={isExternal ? 'noopener noreferrer' : undefined}
      className="w-10 h-10 rounded-full bg-stone-800 flex items-center justify-center hover:bg-emerald-900 hover:text-yellow-500 transition-all duration-300 transform hover:scale-110"
    >
      {icon}
    </a>
  );
}