'use client';

import { useTranslations } from 'next-intl';
import { useState, type FormEvent } from 'react';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';

export interface LoginFormProps {
  next: string;
  initialError?: string | null;
}

type ErrorBody = { error?: { code?: string; message?: string; details?: { properties?: Array<{ id: string; name: string }> } } } | null;

/** Email + password sign-in. POSTs to /api/auth/login, which keeps the tokens in httpOnly cookies. */
export function LoginForm({ next, initialError }: LoginFormProps) {
  const t = useTranslations('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [busy, setBusy] = useState(false);
  /** Filled when the account lives in more than one building and must pick one. */
  const [properties, setProperties] = useState<Array<{ id: string; name: string }>>([]);
  const [propertyId, setPropertyId] = useState('');

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, propertyId: propertyId || undefined }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as ErrorBody;
        const choices = body?.error?.code === 'PROPERTY_REQUIRED' ? (body.error.details?.properties ?? []) : [];
        if (choices.length) setProperties(choices);
        else setError(body?.error?.message ?? 'Couldn’t sign you in. Try again.');
        setBusy(false);
        return;
      }
      // Full navigation so the portal layout renders with the new session cookies.
      window.location.assign(next);
    } catch {
      setError('Can’t reach the server. Try again in a moment.');
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate aria-describedby={error ? 'login-error' : undefined}>
      {error && (
        <div id="login-error">
          <Banner>{error}</Banner>
        </div>
      )}
      <FormField label={t('email')}>
        <Input
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </FormField>
      <FormField label={t('password')}>
        <Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      </FormField>
      {properties.length > 0 && (
        <FormField label={t('property')}>
          <Select
            placeholder="—"
            value={propertyId}
            onChange={(e) => setPropertyId(e.target.value)}
            options={properties.map((p) => ({ value: p.id, label: p.name }))}
            required
          />
        </FormField>
      )}
      <Button
        type="submit"
        variant="primary"
        className="mt-4 w-full"
        disabled={busy || !email || !password || (properties.length > 0 && !propertyId)}
      >
        {busy ? t('submitting') : t('submit')}
      </Button>
    </form>
  );
}
