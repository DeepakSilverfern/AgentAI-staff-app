'use client';

import { useTranslations } from 'next-intl';
import { StaffPageHeader } from '@/components/layout/staff-shell';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { PullToRefresh } from '@/components/ui/pull-to-refresh';
import { Skeleton } from '@/components/ui/skeleton';
import { formatTime } from '@/lib/format';
import { useMyTasks } from '@/hooks/use-my-tasks';
import { useSeenTaskIds } from '@/hooks/use-seen-tasks';
import { isDone, isNew } from '@/lib/task-tones';
import { usePendingTaskIds } from '@/offline/use-offline-queue';
import { OnShiftCard } from './on-shift-card';
import { TaskCard } from './task-card';

export interface MyTasksViewProps {
  userId: string;
  /** "Ravi Kumar, Technician" */
  subtitle: string;
}

/** My tasks (mockup staffApp): on-shift card, then the technician's jobs in the backend's order. */
export function MyTasksView({ userId, subtitle }: MyTasksViewProps) {
  const t = useTranslations('tasks');
  const query = useMyTasks(userId);
  const seen = useSeenTaskIds();
  const unsynced = usePendingTaskIds();
  const data = query.data;

  return (
    <>
      <StaffPageHeader title={t('title')} subtitle={subtitle} />
      <PullToRefresh onRefresh={() => query.refetch()} labels={{ pull: t('pull'), release: t('release'), refreshing: t('refreshing') }}>
        <div className="flex flex-col gap-3 px-4 pt-4">
          {data?.source === 'device' && <Banner tone="agent">{t('savedCopy', { time: formatTime(new Date(data.fetchedAt)) })}</Banner>}
          {query.isPending && (
            <div className="flex flex-col gap-3" role="status" aria-label={t('loading')}>
              <Skeleton className="h-mark w-full" />
              <Skeleton className="h-fab w-full" />
              <Skeleton className="h-fab w-full" />
            </div>
          )}
          {query.isError && !data && (
            <Banner
              action={
                <Button size="sm" onClick={() => void query.refetch()}>
                  {t('retry')}
                </Button>
              }
            >
              {query.error.message || t('error')}
            </Banner>
          )}
          {data && (
            <>
              <OnShiftCard openCount={data.tasks.filter((task) => !isDone(task.status)).length} labels={{ title: t('onShift'), open: (count) => t('open', { count }) }} />
              {data.tasks.length === 0 && <EmptyState>{t('empty')}</EmptyState>}
              {data.tasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  href={`/tasks/${task.id}`}
                  isNew={seen !== null && isNew(task, seen)}
                  savedOffline={unsynced.has(task.id)}
                  labels={{ completed: t('completed'), new: t('new'), savedOffline: t('savedOffline') }}
                />
              ))}
            </>
          )}
        </div>
      </PullToRefresh>
    </>
  );
}
