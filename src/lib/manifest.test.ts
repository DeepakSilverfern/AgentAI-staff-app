import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { THEME_COLORS } from './theme-colors';

const root = resolve(__dirname, '../..');
const manifest = JSON.parse(readFileSync(resolve(root, 'public/manifest.webmanifest'), 'utf8')) as {
  display: string;
  theme_color: string;
  background_color: string;
  icons: Array<{ src: string; sizes: string; purpose: string }>;
};

describe('web manifest', () => {
  it('installs as a standalone app', () => {
    expect(manifest.display).toBe('standalone');
  });

  it('uses the token colours', () => {
    expect(manifest.theme_color).toBe(THEME_COLORS.primary);
    expect(manifest.background_color).toBe(THEME_COLORS.bg.light);
  });

  it('has 192, 512 and maskable icons that exist', () => {
    expect(manifest.icons.map((i) => `${i.sizes}:${i.purpose}`)).toEqual(['192x192:any', '512x512:any', '512x512:maskable']);
    for (const icon of manifest.icons) expect(existsSync(resolve(root, 'public', icon.src.slice(1)))).toBe(true);
  });
});
