/**
 * Browser / PWA chrome colours, from docs/design-tokens.md. Used where CSS variables can't reach:
 * <meta name="theme-color">, the web manifest and the generated icons.
 */
export const THEME_COLORS = {
  /** Status bar over the phone header: --bar-bg (light surface / dark #0E1526). */
  bar: { light: '#ffffff', dark: '#0e1526' },
  /** Splash screen background: --bg. */
  bg: { light: '#f4f6fa', dark: '#070b14' },
  /** Brand: --primary (light). */
  primary: '#16325c',
  /** Dark-mode primary action gradient. */
  gradient: ['#5b8cff', '#7a5cff'],
} as const;
