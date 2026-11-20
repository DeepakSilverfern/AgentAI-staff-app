'use client';

import { useLiveQuery } from 'dexie-react-hooks';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StaffPageHeader } from '@/components/layout/staff-shell';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { Toast } from '@/components/ui/toast';
import { PlayButton, briefingText } from '@/components/voice';
import { CompletionForm } from '@/features/completion';
import { useAudioPlayer } from '@/hooks/use-audio-player';
import { useMyTasks } from '@/hooks/use-my-tasks';
import { useMarkTaskSeen } from '@/hooks/use-seen-tasks';
import { isDone } from '@/lib/task-tones';
import { offlineDb } from '@/offline/db';
import { useBriefing } from '../hooks/use-briefing';
import { useTaskStatus, type StaffStatus } from '../hooks/use-task-status';
import { BriefingCard } from './briefing-card';
import { Timeline, type TimelineEntry } from './timeline';

export interface TaskDetailViewProps {
  userId: string;
  taskId: string;
}

/** Mockup staffTask: which button comes next for each status. */
const NEXT: Record<string, StaffStatus> = { Assigned: 'En route', Reopened: 'En route', Missed: 'En route', 'En route': 'In progress' };

/**
 * Task detail (mockup staffTask): the Work Order agent's briefing, the next status button
 * (I'm on my way -> I've arrived, start work -> completion), and the job's timeline. Works offline
 * from the saved task and briefing; writes are queued by the sync service.
 */
export function TaskDetailView({ userId, taskId }: TaskDetailViewProps) {
  const t = useTranslations('task');
  const tv = useTranslations('voice');
  const player = useAudioPlayer();
  const tasks = useTranslations('tasks');
  const query = useMyTasks(userId);
  const task = query.data?.tasks.find((x) => x.id === taskId);
  useMarkTaskSeen(task?.id);
  const briefing = useBriefing(taskId, Boolean(task));
  const b = briefing.data;
  const { status: liveStatus, savedOffline, setStatus } = useTaskStatus(taskId, task?.status);
  // undefined while loading, null without a draft.
  const draft = useLiveQuery(async () => (await offlineDb().drafts.get(taskId)) ?? null, [taskId]);
  const activity = useLiveQuery(() => offlineDb().activity.where('taskId').equals(taskId).toArray(), [taskId], []);

  // The backend accepted the completion; show it straight away while My tasks refreshes.
  const status = draft?.completedAt && liveStatus === 'In progress' ? 'Awaiting confirmation' : liveStatus;

  const [toast, setToast] = useState<string | null>(null);
  // "Completion submitted" when the backend accepts it while this screen is open (not on a later visit).
  const wasCompleted = useRef<boolean | null>(null);
  useEffect(() => {
    if (draft === undefined) return;
    const done = Boolean(draft?.completedAt);
    if (wasCompleted.current === false && done) setToast(t('completed'));
    wasCompleted.current = done;
  }, [draft, t]);
  const dismiss = useCallback(() => setToast(null), []);

  const back = (
    <Link
      href="/"
      className="inline-flex min-h-touch-lg items-center rounded-control border border-btn-border bg-btn px-3 text-ui font-semibold text-ink no-underline hover:border-btn-hover"
    >
      {t('back')}
    </Link>
  );

  const timeline: TimelineEntry[] = [
    ...activity.map((a) => ({ at: a.at, text: a.text })),
    ...(task ? [{ at: task.createdAt, text: t('created') }] : []),
  ].sort((x, y) => new Date(y.at).getTime() - new Date(x.at).getTime());

  const next = status ? NEXT[status] : undefined;

  return (
    <>
      <StaffPageHeader title={task?.reference ?? tasks('title')} subtitle={task ? (task.unitCode ?? task.location ?? undefined) : undefined} />
      <div className="flex flex-col gap-3 px-4 pb-6 pt-4">
        <div>{back}</div>
        {query.isPending && <Skeleton className="h-fab w-full" label={tasks('loading')} />}
        {query.data && !task && <EmptyState>{t('notFound')}</EmptyState>}
        {task && (
          <>
            <BriefingCard
              title={task.title}
              priority={b?.priority ?? task.priority}
              where={b?.where ?? task.unitCode ?? task.location ?? '—'}
              when={b?.when ?? task.visitWindow}
              dueAt={b?.dueAt ?? task.dueAt}
              done={status ? isDone(status) : false}
              access={b?.access ?? null}
              residentName={b?.residentName ?? null}
              residentNotes={b ? b.residentNotes : task.notes}
              summary={b?.summary}
              history={b?.history ?? null}
              isRepeat={b?.isRepeat ?? task.isRepeat}
              action={
                b && player.supported ? (
                  // A press always reads, even with voice replies muted (mute only stops replies playing by themselves).
                  <PlayButton
                    playing={player.playingId === `briefing:${taskId}`}
                    onToggle={() => player.toggle(briefingText(b), { id: `briefing:${taskId}` })}
                    labels={{ play: tv('readBriefing'), stop: tv('stop') }}
                  />
                ) : null
              }
              labels={{
                badge: t('briefing'),
                where: t('where'),
                when: t('when'),
                sla: t('sla'),
                access: t('access'),
                resident: t('resident'),
                residentSays: t('residentSays'),
                photoCaption: t('photoCaption'),
                history: t('history'),
                noHistory: t('noHistory'),
                repeat: t('repeat'),
                completed: tasks('completed'),
                preparing: briefing.isError ? t('briefingUnavailable') : t('preparing'),
              }}
            />
            {next && (
              <div>
                <Button variant="primary" className="w-full" onClick={() => void setStatus(next)}>
                  {next === 'En route' ? t('onMyWay') : t('arrived')}
                </Button>
                {savedOffline && <p className="mt-1.5 text-center text-small text-muted">{t('savedOffline')}</p>}
              </div>
            )}
            {status === 'In progress' && (
              <>
                {savedOffline && <p className="text-center text-small text-muted">{t('savedOffline')}</p>}
                <CompletionForm taskId={taskId} />
              </>
            )}
            {status && isDone(status) && (
              <div className="rounded-inner border border-inner-border bg-inner p-3 text-ui font-semibold" role="status">
                {status === 'Closed' ? t('closed') : t('awaitingResident')}
              </div>
            )}
            <Timeline title={t('timeline')} entries={timeline} />
          </>
        )}
      </div>
      <Toast message={toast} onDismiss={dismiss} />
    </>
  );
}
