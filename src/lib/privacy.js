export const CONTACT_EMAIL = 'aem.nice.contact@gmail.com';

const KEY = 'audience';

export const isAudienceOn = () => {
  try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; }
};

export const setAudience = (on) => {
  try { on ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, 'off'); } catch { /* stockage indisponible */ }
};

/**
 * Filtre commun à Vercel Analytics et Speed Insights : rien si la personne a
 * refusé, rien pour l'espace admin, et jamais les paramètres d'adresse (ils
 * contiennent les jetons de confirmation, de désinscription et de connexion).
 */
export const filterAudience = (event) => {
  if (!isAudienceOn()) return null;
  const url = event.url.split(/[?#]/)[0];
  if (/\/admin\/?$/.test(url)) return null;
  return { ...event, url };
};
