'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { StaffPageHeader } from '@/components/layout/staff-shell';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useTheme } from '@/hooks/use-theme';
import { signOut } from '@/lib/sign-out';
import { useOfflineQueue } from '@/offline/use-offline-queue';

export interface ProfileViewProps {
  name: string;
  email: string;
  propertyName?: string;
  roleLabel: string | null;
}

/** Account details, theme and sign-out. */
export function ProfileView({ name, email, propertyName, roleLabel }: ProfileViewProps) {
  const t = useTranslations();
  const { theme, toggle } = useTheme();
  const { pending } = useOfflineQueue();
  const [busy, setBusy] = useState(false);

  return (
    <>
      <StaffPageHeader title={t('profile.title')} subtitle={name} />
      <div className="flex flex-col gap-3 px-4 pt-4">
        <div>
          <Link
            href="/"
            className="inline-flex min-h-touch-lg items-center rounded-control border border-btn-border bg-btn px-3 text-ui font-semibold text-ink no-underline hover:border-btn-hover"
          >
            {t('tasks.title')}
          </Link>
        </div>
        <Card>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-small">
            <dt className="text-muted">{t('profile.email')}</dt>
            <dd className="font-semibold">{email}</dd>
            {propertyName && (
              <>
                <dt className="text-muted">{t('profile.property')}</dt>
                <dd className="font-semibold">{propertyName}</dd>
              </>
            )}
            {roleLabel && (
              <>
                <dt className="text-muted">{t('profile.role')}</dt>
                <dd className="font-semibold">{roleLabel}</dd>
              </>
            )}
          </dl>
        </Card>
        <Card>
          <div className="flex items-center justify-between gap-2">
            <b>{t('profile.theme')}</b>
            <ThemeToggle theme={theme} onToggle={toggle} labels={{ toLight: t('shell.themeToLight'), toDark: t('shell.themeToDark') }} />
          </div>
        </Card>
        {pending > 0 && <p className="text-small font-semibold text-danger">{t('profile.unsent', { count: pending })}</p>}
        <Button
          variant="danger"
          className="w-full"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            void signOut();
          }}
        >
          {t('shell.signOut')}
        </Button>
      </div>
    </>
  );
}
