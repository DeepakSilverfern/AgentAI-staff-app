import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { BrandMark } from '@/components/layout/brand-mark';
import { RetryButton } from './retry-button';

export const metadata: Metadata = { title: 'Offline' };

/** Precached by the service worker; shown for any page while offline. Holds no personal data. */
export default async function OfflinePage() {
  const t = await getTranslations('offline');
  return (
    <main className="grid min-h-dvh place-items-center bg-screen px-5 py-7 text-center">
      <div className="max-w-panel">
        <div className="mb-4 flex justify-center">
          <BrandMark />
        </div>
        <h1 className="text-heading">{t('title')}</h1>
        <p className="mb-4.5 mt-2 text-muted">{t('body')}</p>
        <RetryButton label={t('retry')} />
      </div>
    </main>
  );
}
