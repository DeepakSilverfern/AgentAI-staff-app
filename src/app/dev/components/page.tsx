import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ComponentDemo } from './component-demo';

export const metadata: Metadata = { title: 'Components' };

/** Component demo page (CLAUDE.md reuse rule 6). Development only. */
export default function ComponentsPage() {
  if (process.env.NODE_ENV === 'production' && process.env.SHOW_DEMO !== '1') notFound();
  return <ComponentDemo />;
}
