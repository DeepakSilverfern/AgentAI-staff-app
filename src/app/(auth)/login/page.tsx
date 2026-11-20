import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Brand } from '@/components/layout/brand-mark';
import { Card } from '@/components/ui/card';
import { LoginForm } from '@/features/auth/components/login-form';
import { safeNext } from '@/lib/session';

export const metadata: Metadata = { title: 'Sign in' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  const t = await getTranslations();
  return (
    <main className="grid min-h-dvh place-items-center bg-screen px-4 py-7">
      <div className="w-full max-w-dialog">
        <div className="mb-5.5">
          <Brand name={t('app.name')} subtitle={t('app.tagline')} />
        </div>
        <Card variant="panel">
          <h1 className="text-heading">{t('login.title')}</h1>
          <p className="mb-2 mt-1 text-small text-muted">{t('login.lede')}</p>
          <LoginForm next={safeNext(next)} initialError={error === 'role' ? t('login.roleError') : null} />
        </Card>
      </div>
    </main>
  );
}
