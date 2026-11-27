'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { statusKey } from '@/lib/task-tones';

/** The label the design shows for a backend status ("Assigned" -> "To do"), in the current language. */
export function useStatusLabel(): (status: string) => string {
  const t = useTranslations('status');
  return useCallback((status: string) => {
    const key = statusKey(status);
    return key ? t(key) : status;
  }, [t]);
}
