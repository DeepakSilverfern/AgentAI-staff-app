import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Noto_Kufi_Arabic, Noto_Sans_Arabic, Plus_Jakarta_Sans } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { themeInitScript } from '@/hooks/use-theme';
import { dirFor, isLocale } from '@/i18n/config';
import { THEME_COLORS } from '@/lib/theme-colors';
import { Providers } from './providers';
import '@/styles/globals.css';

// Variable fonts: Plus Jakarta Sans (display + body, 400–800) and JetBrains Mono (labels, metadata).
const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta', display: 'swap' });
const jetbrains = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', display: 'swap' });
const notoArabic = Noto_Sans_Arabic({ subsets: ['arabic'], variable: '--font-arabic', display: 'swap' });
const kufiArabic = Noto_Kufi_Arabic({ subsets: ['arabic'], variable: '--font-arabic-display', display: 'swap' });

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('app');
  return {
    title: { default: t('name'), template: `%s · ${t('name')}` },
    description: t('tagline'),
    applicationName: t('name'),
    manifest: '/manifest.webmanifest',
    appleWebApp: { capable: true, title: t('shortName'), statusBarStyle: 'default' },
    formatDetection: { telephone: false },
    icons: {
      icon: [
        { url: '/icons/favicon-32.png', sizes: '32x32', type: 'image/png' },
        { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      ],
      apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180' }],
    },
  };
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Content may extend under the home indicator; the tab bar pads by env(safe-area-inset-bottom).
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: THEME_COLORS.bar.light },
    { media: '(prefers-color-scheme: dark)', color: THEME_COLORS.bar.dark },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const raw = await getLocale();
  const locale = isLocale(raw) ? raw : 'en';
  return (
    <html
      lang={locale}
      dir={dirFor(locale)}
      // The design is light-first: start light whatever the OS says; the top-bar toggle (saved choice) can switch to dark.
      data-theme="light"
      suppressHydrationWarning
      className={`${jakarta.variable} ${jetbrains.variable} ${notoArabic.variable} ${kufiArabic.variable}`}
    >
      <body>
        {/* Before first paint: saved theme, so there's no flash. Runs after the theme-color metas exist. */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <NextIntlClientProvider>
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
