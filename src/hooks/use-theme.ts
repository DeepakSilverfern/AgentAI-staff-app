'use client';

import { useCallback, useEffect, useState } from 'react';
import { THEME_COLORS } from '@/lib/theme-colors';

export type Theme = 'light' | 'dark';
export const THEME_STORAGE_KEY = 'rs-staff-theme';

function resolved(): Theme {
  if (typeof document === 'undefined') return 'light';
  const attr = document.documentElement.dataset.theme;
  if (attr === 'light' || attr === 'dark') return attr;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** Keeps the phone status bar (and installed app title bar) in the chosen theme's colour. */
function syncThemeColor(theme: Theme) {
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
    m.content = THEME_COLORS.bar[theme];
  });
}

/**
 * Light / dark switch. Without a saved choice the app starts light (<html data-theme="light"> + themeInitScript);
 * the toggle saves an explicit choice in localStorage and on <html data-theme>.
 */
export function useTheme() {
  const [theme, setThemeState] = useState<Theme>('light');

  useEffect(() => {
    setThemeState(resolved());
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const onChange = () => setThemeState(resolved());
    mq?.addEventListener('change', onChange);
    // Keeps every toggle (top bar, Profile) in step when another one changes <html data-theme>.
    const observer = typeof MutationObserver === 'undefined' ? null : new MutationObserver(onChange);
    observer?.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => {
      mq?.removeEventListener('change', onChange);
      observer?.disconnect();
    };
  }, []);

  const setTheme = useCallback((next: Theme) => {
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage blocked: the choice still applies for this page.
    }
    syncThemeColor(next);
    setThemeState(next);
  }, []);

  const toggle = useCallback(() => setTheme(resolved() === 'dark' ? 'light' : 'dark'), [setTheme]);

  return { theme, setTheme, toggle };
}

/** Inline script: applies the saved theme, or light when nothing is saved (the design is light-first), and the status bar colour, before first paint. */
export const themeInitScript = `try{var t=localStorage.getItem('${THEME_STORAGE_KEY}');if(t!=='dark')t='light';document.documentElement.dataset.theme=t;var c=t==='dark'?'${THEME_COLORS.bar.dark}':'${THEME_COLORS.bar.light}';document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.content=c})}catch(e){}`;
