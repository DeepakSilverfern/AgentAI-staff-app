'use client';

import { useTranslations } from 'next-intl';
import { StaffPageHeader } from '@/components/layout/staff-shell';
import { MyTaskList } from '@/components/shared/my-task-list';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { PullToRefresh } from '@/components/ui/pull-to-refresh';
import { Skeleton } from '@/components/ui/skeleton';
import { useBriefing } from '@/features/task-detail';
import { dayPart, firstName, formatTime } from '@/lib/format';
import { useMyTasks } from '@/hooks/use-my-tasks';
import type { StaffProfile } from '@/lib/api/types';
import { isDone } from '@/lib/task-tones';
import { HowItWorksCard } from './how-it-works-card';
import { UpNextCard } from './up-next-card';

export interface MyTasksViewProps {
  userId: string;
  /** "Ravi Kumar" */
  userName: string;
  /** "Technician" */
  roleLabel?: string | null;
  /** GET /v1/me staffProfile: building, shift hours and on-shift state; null hides them. */
  profile?: StaffProfile | null;
}

/**
 * My tasks (mockup staffApp + staffOverview): the task list (on-shift head, Open / Closed) beside a greeting,
 * the next open job with its AI briefing, and how a task works. Phones: list first, overview under it.
 */
export function MyTasksView({ userId, userName, roleLabel, profile = null }: MyTasksViewProps) {
  const t = useTranslations('tasks');
  const query = useMyTasks(userId);
  const data = query.data;
  const open = data?.tasks.filter((task) => !isDone(task.status)) ?? [];
  const next = open[0];
  const briefing = useBriefing(next?.id ?? '', Boolean(next));

  return (
    <PullToRefresh onRefresh={() => query.refetch()} labels={{ pull: t('pull'), release: t('release'), refreshing: t('refreshing') }}>
      {data?.source === 'device' && <Banner tone="agent">{t('savedCopy', { time: formatTime(new Date(data.fetchedAt)) })}</Banner>}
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
      <div className="grid items-start gap-6 @desk:grid-cols-[340px_minmax(0,1fr)]">
        {query.isPending ? (
          <div className="flex flex-col gap-3" role="status" aria-label={t('loading')}>
            <Skeleton className="h-tile-lg w-full" />
            <Skeleton className="h-fab w-full" />
            <Skeleton className="h-fab w-full" />
          </div>
        ) : data ? (
          <MyTaskList tasks={data.tasks} userName={userName} roleLabel={roleLabel} profile={profile} className="@desk:sticky @desk:top-[92px] @desk:max-h-[calc(100dvh-112px)]" />
        ) : (
          <div />
        )}
        <div className="flex min-w-0 flex-col gap-3.5">
          <StaffPageHeader
            title={t(`greeting.${dayPart()}`, { name: firstName(userName) })}
            // Mockup: "You have 2 open tickets today · Shift 07:00–16:00" (hours as the backend sends them); just
            // "You’re all caught up for today." when nothing is open.
            subtitle={
              data
                ? [t('summary', { count: open.length }), open.length && profile?.shift ? t('shift', { hours: profile.shift }) : null].filter(Boolean).join(' · ')
                : undefined
            }
            className="!mb-0.5"
          />
          {data && data.tasks.length === 0 && <EmptyState>{t('empty')}</EmptyState>}
          {next && (
            <UpNextCard
              task={next}
              href={`/tasks/${next.id}`}
              briefing={briefing.data?.summary}
              labels={{ upNext: t('upNext'), open: t('openTask'), aiBriefing: t('aiBriefing') }}
            />
          )}
          <HowItWorksCard
            title={t('howTitle')}
            steps={[
              { title: t('how1Title'), body: t('how1Body') },
              { title: t('how2Title'), body: t('how2Body') },
              { title: t('how3Title'), body: t('how3Body') },
            ]}
          />
        </div>
      </div>
    </PullToRefresh>
  );
}
