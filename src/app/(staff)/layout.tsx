import type { ReactNode } from 'react';
import { getMe } from '@/lib/api/me';
import { vapidPublicKey } from '@/lib/env';
import { StaffFrame } from './staff-frame';

/** Signed-in area: verifies the session and role (GET /v1/me) and wraps every screen in the staff shell. */
export default async function StaffLayout({ children }: { children: ReactNode }) {
  const me = await getMe();
  return <StaffFrame userId={me.id} userName={me.name} propertyName={me.propertyName ?? null} vapidPublicKey={vapidPublicKey()}>{children}</StaffFrame>;
}
