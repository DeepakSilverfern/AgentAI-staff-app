import { MyTasksView } from '@/features/tasks';
import { getMe } from '@/lib/api/me';
import { staffRoleLabel } from '@/lib/auth';

export default async function MyTasksPage() {
  const me = await getMe();
  return <MyTasksView userId={me.id} userName={me.name} roleLabel={staffRoleLabel(me.roles)} profile={me.staffProfile ?? null} />;
}
