import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactElement } from 'react';
import en from '@/messages/en.json';

/** Renders with a fresh QueryClient (no retries) and English messages, as the app does. */
export function renderWithProviders(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return {
    client,
    ...render(
      <NextIntlClientProvider locale="en" messages={en} timeZone="Asia/Dubai">
        <QueryClientProvider client={client}>{ui}</QueryClientProvider>
      </NextIntlClientProvider>,
    ),
  };
}

/** A successful openapi-fetch result. */
export const ok = <T,>(data: T) => ({ data, error: undefined, response: new Response(null, { status: 200 }) });
export const fail = (status: number) => ({ data: undefined, error: { error: { code: 'X', message: 'Nope' } }, response: new Response(null, { status }) });
