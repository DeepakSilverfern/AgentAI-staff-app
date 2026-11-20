'use client';

import { Button } from '@/components/ui/button';

export function RetryButton({ label }: { label: string }) {
  return (
    <Button variant="primary" onClick={() => window.location.reload()}>
      {label}
    </Button>
  );
}
