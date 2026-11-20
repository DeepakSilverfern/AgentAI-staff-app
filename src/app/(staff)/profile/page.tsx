import type { Metadata } from 'next';
import { ProfileView } from '@/features/profile';
import { getMe } from '@/lib/api/me';
import { staffRoleLabel } from '@/lib/auth';

export const metadata: Metadata = { title: 'Profile' };

export default async function ProfilePage() {
  const me = await getMe();
  return <ProfileView name={me.name} email={me.email} propertyName={me.propertyName} roleLabel={staffRoleLabel(me.roles)} />;
}
