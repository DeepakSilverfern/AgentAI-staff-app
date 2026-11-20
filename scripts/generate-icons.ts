/**
 * pnpm icons
 * Renders the brand mark (building on primary, as in components/layout/brand-mark) to the PWA icons
 * in public/icons/. Colours come from src/lib/theme-colors.ts (docs/design-tokens.md).
 */
import { mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { THEME_COLORS } from '../src/lib/theme-colors';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'public/icons');

/** The 24-unit mark scaled into a square; `inset` is the fraction of padding each side. */
function svg(size: number, { inset, rounded }: { inset: number; rounded: boolean }) {
  const pad = size * inset;
  const scale = (size - pad * 2) / 24;
  const radius = rounded ? size * 0.22 : 0;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${radius}" fill="${THEME_COLORS.primary}"/>
  <g transform="translate(${pad} ${pad}) scale(${scale})" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M5 21V8l5-3v16M10 21V3l7 4v14M3 21h18"/>
    <path d="M19.5 2.5l.6 1.3 1.4.6-1.4.6-.6 1.3-.6-1.3-1.3-.6 1.3-.6z" fill="#fff"/>
  </g>
</svg>`);
}

const icons = [
  // "any" icons: rounded tile, mark fills most of it.
  { file: 'icon-192.png', size: 192, inset: 0.18, rounded: true },
  { file: 'icon-512.png', size: 512, inset: 0.18, rounded: true },
  // Maskable: full-bleed square, mark inside the 80% safe zone.
  { file: 'maskable-512.png', size: 512, inset: 0.28, rounded: false },
  // iOS rounds the corners itself and shows transparency as black.
  { file: 'apple-touch-icon.png', size: 180, inset: 0.2, rounded: false },
  { file: 'favicon-32.png', size: 32, inset: 0.12, rounded: true },
];

await mkdir(out, { recursive: true });
for (const icon of icons) {
  await sharp(svg(icon.size, icon)).png().toFile(resolve(out, icon.file));
}
console.log(`Wrote ${icons.length} icons to public/icons/`);
