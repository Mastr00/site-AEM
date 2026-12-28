#!/usr/bin/env node
/**
 * Dessine les motifs zellige du site : étoile à 8 branches (khatam) et croix,
 * le pavage marocain classique. Tout est calculé, rien n'est généré par image.
 *
 *   node scripts/build-zellige.mjs
 *
 * Le motif est monochrome : il sert de masque CSS (voir .zellige dans
 * index.css), sa couleur vient donc de `currentColor`.
 */
import { writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const PUBLIC = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const n = (v) => +v.toFixed(2);

/** Contour d'un khatam = deux carrés superposés, tournés de 45°. */
export function khatam(cx, cy, R) {
  const r = (R * Math.cos(Math.PI / 4)) / Math.cos(Math.PI / 8);
  return Array.from({ length: 16 }, (_, i) => {
    const rad = i % 2 ? r : R;
    const a = (i * Math.PI) / 8;
    return `${n(cx + rad * Math.cos(a))},${n(cy + rad * Math.sin(a))}`;
  }).join(' ');
}

const T = 96; // pas du pavage ; les pointes des étoiles voisines se touchent
const c = T / 2;

const tile = `<svg xmlns="http://www.w3.org/2000/svg" width="${T}" height="${T}" viewBox="0 0 ${T} ${T}">
  <g fill="none" stroke="#000" stroke-width="1.25" stroke-linejoin="miter">
    <polygon points="${khatam(c, c, c)}"/>
    <polygon points="${khatam(c, c, c * 0.62)}"/>
  </g>
</svg>
`;

await writeFile(join(PUBLIC, 'zellige.svg'), tile);

/**
 * Fond des pages : un autre motif que les détails. Rosace à 12 branches,
 * étoiles à 6 et à 4, sur un pavage dodécagone / hexagone / carré. Chaque trait
 * part du milieu d'un côté avec le même angle, d'où l'entrelacs continu.
 */
const ANGLE = (67 * Math.PI) / 180;

/** Étoile à `b` branches ; r = centre → pointe, renvoie aussi le rayon des creux. */
function etoile(cx, cy, b, r, rotation) {
  const tan = Math.tan(Math.PI / b);
  const t = (tan * r) / (Math.cos(ANGLE) + tan * Math.sin(ANGLE));
  const creux = Math.hypot(r - t * Math.sin(ANGLE), t * Math.cos(ANGLE));
  const points = Array.from({ length: 2 * b }, (_, i) => {
    const rad = i % 2 ? creux : r;
    const a = (rotation * Math.PI) / 180 + (i * Math.PI) / b;
    return `${n(cx + rad * Math.cos(a))},${n(cy + rad * Math.sin(a))}`;
  }).join(' ');
  return { creux, svg: `<polygon points="${points}"/>` };
}

const L = 480; // distance entre deux rosaces
const H = L * Math.sqrt(3);
const cote = L / (3 + Math.sqrt(3));
const R12 = (cote * (2 + Math.sqrt(3))) / 2;
const formes = [];
for (let j = -1; j <= 3; j++) {
  for (let i = -1; i <= 2; i++) {
    const x = i * L + (j % 2 ? L / 2 : 0);
    const y = (j * H) / 2;
    const rosace = etoile(x, y, 12, R12, 0);
    formes.push(rosace.svg);
    // Cœur : ses pointes touchent les creux de la rosace et dessinent les pétales.
    formes.push(etoile(x, y, 12, rosace.creux, 15).svg);
    formes.push(etoile(x, y + L / Math.sqrt(3), 6, (cote * Math.sqrt(3)) / 2, 30).svg);
    formes.push(etoile(x + L / 2, y + L / Math.sqrt(3) / 2, 6, (cote * Math.sqrt(3)) / 2, 30).svg);
    for (const a of [0, 60, 120]) {
      const rad = (a * Math.PI) / 180;
      formes.push(etoile(x + (L / 2) * Math.cos(rad), y + (L / 2) * Math.sin(rad), 4, cote / 2, a).svg);
    }
  }
}
await writeFile(join(PUBLIC, 'zellige-fond.svg'), `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${n(H)}" viewBox="0 0 ${L} ${n(H)}">
  <g fill="none" stroke="#000" stroke-width="2.25" stroke-linejoin="round">
    ${formes.join('\n    ')}
  </g>
</svg>
`);

const icon = (size, R) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="AEM Nice-PACA">
  <rect width="${size}" height="${size}" fill="#064e3b"/>
  <polygon points="${khatam(size / 2, size / 2, R)}" fill="#D4AF37"/>
  <polygon points="${khatam(size / 2, size / 2, R * 0.55)}" fill="#064e3b"/>
</svg>
`;
await writeFile(join(PUBLIC, 'favicon.svg'), icon(64, 27));
await writeFile(join(PUBLIC, 'app-icon.svg'), icon(512, 185)); // marge pour les icônes « maskable »

// Image de partage (WhatsApp, Facebook…) : logo entier entre deux pans de zellige.
await writeFile(join(PUBLIC, 'og-image.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" role="img" aria-label="AEM Nice-PACA">
  <defs>
    <pattern id="z" width="105" height="105" patternUnits="userSpaceOnUse">
      <g fill="none" stroke="#D4AF37" stroke-width="1.5">
        <polygon points="${khatam(52.5, 52.5, 52.5)}"/>
        <polygon points="${khatam(52.5, 52.5, 32.5)}"/>
      </g>
    </pattern>
  </defs>
  <rect width="1200" height="630" fill="#FAF8F3"/>
  <rect width="210" height="630" fill="#064e3b"/>
  <rect width="210" height="630" fill="url(#z)"/>
  <g transform="translate(990 0)">
    <rect width="210" height="630" fill="#064e3b"/>
    <rect width="210" height="630" fill="url(#z)"/>
  </g>
  <image href="/logo-full.png" x="306" y="65" width="588" height="500"/>
</svg>
`);
console.log('[build-zellige] OK');
