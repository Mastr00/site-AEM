#!/usr/bin/env node
/**
 * Convertit public/og-image.svg → public/og-image.png et public/og-image.jpg.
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
];

for (const { src, out, width } of conversions) {
  const svg = await readFile(join(ROOT, src));
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
    background: '#064e3b', // match gradient start → couverture propre si fond transparent
    font: { loadSystemFonts: false }, // pas de dépendance système, on ne fait que du texte vectorisé
  });
  const png = resvg.render().asPng();
  await writeFile(join(ROOT, out), png);
  console.log(`  ✓ ${src} → ${out} (${(png.length / 1024).toFixed(1)} KB)`);
}

console.log('[build-og] OK');
