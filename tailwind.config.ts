import type { Config } from 'tailwindcss';
import containerQueries from '@tailwindcss/container-queries';
import plugin from 'tailwindcss/plugin';

/**
 * Every value maps to src/styles/tokens.css (built from docs/design-tokens.md).
 * Default Tailwind colours, radii, spacing and font sizes are replaced, not extended,
 * so an off-token class fails to compile instead of drifting.
 */
const v = (name: string) => `var(--${name})`;

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  darkMode: ['variant', ['[data-theme="dark"] &', '[data-theme-scope="dark"] &']],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      white: '#ffffff',
      bg: v('bg'),
      surface: v('surface'),
      sunk: v('sunk'),
      ink: v('ink'),
      muted: v('muted'),
      line: v('line'),
      primary: { DEFAULT: v('primary'), soft: v('primary-soft'), on: v('on-primary') },
      agent: { DEFAULT: v('agent'), soft: v('agent-soft'), ink: v('agent-ink') },
      danger: { DEFAULT: v('danger'), soft: v('danger-soft') },
      success: { DEFAULT: v('success'), soft: v('success-soft') },
      frame: v('frame'),
      'card-border': v('card-border'),
      'btn-border': v('btn-border'),
      'input-border': v('input-border'),
      'float-border': v('float-border'),
      'topbar-border': v('topbar-border'),
      'inner-border': v('inner-border'),
      'chip-border': v('chip-border'),
      'chip-ink': v('chip-ink'),
      'count-ink': v('count-ink'),
      'nav-current-ink': v('nav-current-ink'),
      'pill-info-ink': v('pill-info-ink'),
      'pill-success-ink': v('pill-success-ink'),
      'pill-danger-ink': v('pill-danger-ink'),
      'pill-agent-ink': v('pill-agent-ink'),
      'toast-ink': v('toast-ink'),
      'primary-action-ink': v('primary-action-ink'),
      'banner-border': v('banner-border'),
      'bar-border': v('bar-border'),
      tab: { DEFAULT: v('tab-ink'), current: v('tab-current-ink') },
      'tab-badge-ink': v('tab-badge-ink'),
    },
    // Spacing scale (px): 4, 6, 8, 10, 12, 14, 16, 18, 22, 28, plus 20 for page padding (tokens: 20–22). Keys are n x 4px.
    spacing: {
      0: '0px',
      px: '1px',
      0.5: '2px',
      1: '4px',
      1.5: '6px',
      2: '8px',
      2.5: '10px',
      3: '12px',
      3.5: '14px',
      4: '16px',
      4.5: '18px',
      5: '20px',
      5.5: '22px',
      7: '28px',
    },
    borderRadius: {
      none: '0px',
      seg: '3px',
      tail: '4px', // chat bubble corner nearest the sender (design-tokens: Chat 16/16/4/16)
      tag: '6px',
      'btn-sm': '8px',
      control: '10px', // inputs and buttons
      inner: '12px',
      card: '14px',
      panel: '16px',
      sheet: '18px',
      composer: '22px', // composer input (mockup .composer input)
      full: '9999px',
    },
    fontFamily: {
      display: v('font-display'),
      body: v('font-body'),
      mono: ['ui-monospace', 'Menlo', 'monospace'],
    },
    fontSize: {
      badge: ['10px', { lineHeight: '1' }],
      tab: ['11px', { lineHeight: '1.2' }],
      count: ['11.5px', { lineHeight: '1' }],
      label: ['12px', { lineHeight: '1.4' }],
      caption: ['12.5px', { lineHeight: '1.4' }],
      small: ['13px', { lineHeight: '1.45' }],
      meta: ['13.5px', { lineHeight: '1.45' }],
      ui: ['14px', { lineHeight: '1.4' }],
      body: ['15px', { lineHeight: '1.5' }],
      card: ['15.5px', { lineHeight: '1.15' }],
      panel: ['16px', { lineHeight: '1.15' }],
      brand: ['17px', { lineHeight: '1.1' }],
      section: ['18px', { lineHeight: '1.15' }],
      // Phone app header title (mockup .apphead h2).
      apphead: ['19px', { lineHeight: '1.15' }],
      dialog: ['20px', { lineHeight: '1.15' }],
      heading: ['22px', { lineHeight: '1.15' }],
      display: ['28px', { lineHeight: '1.15' }],
      kpi: ['34px', { lineHeight: '1' }],
    },
    fontWeight: {
      normal: '400',
      medium: '500',
      semibold: '600',
      heading: '650',
      bold: '700',
      brand: '750',
    },
    extend: {
      // CLAUDE.md: bottom tabs on phones, side nav from 1024px. The shell uses container queries
      // (@desk = @[1024px]) so the demo page can show phone and desktop widths side by side.
      containers: { desk: '1024px' },
      opacity: { 45: '0.45' },
      // Layers from the mockup: top bar / tab bar 40, scrim 60, sheet 61, dialog 62, toast 70.
      zIndex: { topbar: '40', tabbar: '40', scrim: '60', sheet: '61', dialog: '62', toast: '70' },
      width: { seg: '16px', 'play-inv': '24px', play: '28px', mark: '34px', compose: '42px', touch: '44px', 'touch-lg': '48px', fab: '58px', nav: '220px', phone: '390px', tabicon: '22px' },
      height: { seg: '5px', badge: '16px', 'play-inv': '24px', play: '28px', mark: '34px', compose: '42px', touch: '44px', 'touch-lg': '48px', fab: '58px', count: '19px', tabicon: '22px' },
      minWidth: { badge: '16px', count: '19px', touch: '44px', 'touch-lg': '48px' },
      minHeight: { touch: '44px', 'touch-lg': '48px' },
      maxWidth: { page: '1440px', content: '760px', dialog: '420px', panel: '400px', nav: '220px', photo: '200px' },
      boxShadow: {
        card: v('card-shadow'),
        float: v('float-shadow'),
        fab: v('fab-shadow'),
        primary: v('primary-action-shadow'),
        'nav-current': v('nav-current-shadow'),
      },
      backgroundColor: {
        btn: v('btn-bg'),
        input: v('input-bg'),
        chip: v('chip-bg'),
        'chip-hover': v('chip-bg-hover'),
        count: v('count-bg'),
        'nav-current': v('nav-current-bg'),
        'pill-info': v('pill-info-bg'),
        'pill-success': v('pill-success-bg'),
        'pill-danger': v('pill-danger-bg'),
        'pill-agent': v('pill-agent-bg'),
        'trace-box': v('trace-box-bg'),
        banner: v('banner-bg'),
        inner: v('inner-bg'),
        toast: v('toast-bg'),
        topbar: v('topbar-bg'),
        float: v('float-bg'),
        scrim: v('scrim'),
        screen: v('screen-bg'),
        bar: v('bar-bg'),
        sheet: v('sheet-bg'),
        'tab-badge': v('tab-badge-bg'),
        'inv-play': v('inv-play-bg'),
        'inv-play-hover': v('inv-play-bg-hover'),
      },
      borderColor: { 'btn-hover': v('btn-border-hover') },
      keyframes: {
        pulse: { '0%, 100%': { opacity: '0.25' }, '50%': { opacity: '1' } },
        ring: { '0%': { boxShadow: '0 0 0 0 var(--ring-from)' }, '100%': { boxShadow: '0 0 0 18px var(--ring-to)' } },
        'sheet-up': { from: { transform: 'translateY(100%)' }, to: { transform: 'translateY(0)' } },
      },
      animation: {
        'seg-pulse': 'pulse 1.4s ease-in-out infinite',
        ring: 'ring 1.4s ease-out infinite',
        'ring-slow': 'ring 1.6s ease-out infinite',
        'sheet-up': 'sheet-up 0.22s ease-out',
      },
    },
  },
  plugins: [
    containerQueries,
    // Backgrounds that are a colour in light and a gradient in dark need the `background` shorthand.
    plugin(({ addUtilities }) => {
      addUtilities({
        '.paint-page': { background: v('page-bg') },
        '.paint-card': { background: v('card-bg') },
        '.paint-primary': { background: v('primary-action-bg') },
        '.paint-mark': { background: v('mark-bg') },
      });
    }),
  ],
};

export default config;
