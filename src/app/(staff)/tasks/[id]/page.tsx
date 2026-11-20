import { TaskDetailView } from '@/features/task-detail';
import { getMe } from '@/lib/api/me';

export default async function TaskPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, me] = await Promise.all([params, getMe()]);
  return <TaskDetailView userId={me.id} taskId={id} />;
}
