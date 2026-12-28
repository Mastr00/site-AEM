import React from 'react';

/**
 * Logo détouré (sans fond). `onDark` force la version claire ;
 * sinon elle suit le thème.
 */
export default function Logo({ className = 'h-12', onDark = false }) {
  const props = { alt: 'AEM Nice-PACA', width: 513, height: 240 };
  if (onDark) return <img src="/logo-mark-light.png" {...props} className={`${className} w-auto`} />;
  return (
    <>
      <img src="/logo-mark.png" {...props} className={`${className} w-auto dark:hidden`} />
      <img src="/logo-mark-light.png" {...props} className={`${className} w-auto hidden dark:block`} />
    </>
  );
}
