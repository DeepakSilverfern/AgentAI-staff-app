import { MyTasksView } from '@/features/tasks';
import { getMe } from '@/lib/api/me';
import { staffRoleLabel } from '@/lib/auth';

export default async function MyTasksPage() {
  const me = await getMe();
  const subtitle = [me.name, staffRoleLabel(me.roles)].filter(Boolean).join(', ');
  return <MyTasksView userId={me.id} subtitle={subtitle} />;
}
