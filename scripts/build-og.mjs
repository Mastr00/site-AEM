#!/usr/bin/env node
/**
 * Convertit public/og-image.svg → og-image.png, et app-icon.svg → icônes PNG.
 * Appelé en `prebuild` pour que Vercel régénère le PNG à chaque déploiement.
 *
 * Raison : Facebook / WhatsApp / LinkedIn ne lisent PAS le SVG dans les
 * Open Graph tags. Il faut un PNG ou un JPG. On garde le SVG comme source
 * éditable, et on dérive le PNG/JPG automatiquement.
 *
 * Le favicon SVG, lui, reste SVG — les navigateurs modernes le gèrent très
 * bien et le SVG est préférable (vectoriel, poids ridicule).
 */
import { Resvg } from '@resvg/resvg-js';
import { readFile, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

const conversions = [
  {
    src: 'public/og-image.svg',
    out: 'public/og-image.png',
    width: 1200, // Open Graph recommande 1200×630
  },
  { src: 'public/app-icon.svg', out: 'public/apple-touch-icon.png', width: 180 },
  { src: 'public/app-icon.svg', out: 'public/icon-192.png', width: 192 },
  { src: 'public/app-icon.svg', out: 'public/icon-512.png', width: 512 },
];

for (const { src, out, width } of conversions) {
  // Le SVG référence le logo par son chemin public ; resvg a besoin d'une data URI.
  const logo = (await readFile(join(ROOT, 'public/logo-full.png'))).toString('base64');
  const svg = (await readFile(join(ROOT, src), 'utf8'))
    .replace('href="/logo-full.png"', `href="data:image/png;base64,${logo}"`);
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
    font: { loadSystemFonts: false }, // pas de dépendance système : ne pas mettre de <text> dans les SVG, il ne serait pas rendu
  });
  const png = resvg.render().asPng();
  await writeFile(join(ROOT, out), png);
  console.log(`  ✓ ${src} → ${out} (${(png.length / 1024).toFixed(1)} KB)`);
}

console.log('[build-og] OK');
