'use client';

import { useLiveQuery } from 'dexie-react-hooks';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StaffPageHeader } from '@/components/layout/staff-shell';
import { MyTaskList } from '@/components/shared/my-task-list';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Pill } from '@/components/ui/pill';
import { Skeleton } from '@/components/ui/skeleton';
import { Toast } from '@/components/ui/toast';
import { PlayButton, briefingText } from '@/components/voice';
import { CompletionForm } from '@/features/completion';
import { useAudioPlayer } from '@/hooks/use-audio-player';
import { useMyTasks } from '@/hooks/use-my-tasks';
import { useStatusLabel } from '@/hooks/use-status-label';
import { useMarkTaskSeen } from '@/hooks/use-seen-tasks';
import type { StaffProfile } from '@/lib/api/types';
import { isDone, statusTone } from '@/lib/task-tones';
import { offlineDb } from '@/offline/db';
import { useBriefing } from '../hooks/use-briefing';
import { useTaskStatus, type StaffStatus } from '../hooks/use-task-status';
import { BriefingCard } from './briefing-card';
import { JobStepper } from './job-stepper';
import { Timeline, type TimelineEntry } from './timeline';

export interface TaskDetailViewProps {
  userId: string;
  taskId: string;
  /** For the task list beside the detail (from 1024px). */
  userName: string;
  roleLabel?: string | null;
  /** GET /v1/me staffProfile for the list head beside the detail; null hides building and shift state. */
  profile?: StaffProfile | null;
}

/** Mockup staffTask: which button comes next for each status. */
const NEXT: Record<string, StaffStatus> = { Assigned: 'En route', Reopened: 'En route', Missed: 'En route', 'En route': 'In progress' };

/**
 * Task detail (mockup staffDetail): breadcrumb back to all tasks, the task heading with its status, the next-step
 * card (I'm on my way -> I've arrived, start work -> completion with evidence), the Work Order agent's briefing and
 * the job's timeline. From 1024px the task list stays beside it (mockup .wportal.staff.has-task); on phones the
 * detail replaces the list. Works offline from the saved task and briefing; writes are queued by the sync service.
 */
export function TaskDetailView({ userId, taskId, userName, roleLabel, profile = null }: TaskDetailViewProps) {
  const t = useTranslations('task');
  const tv = useTranslations('voice');
  const player = useAudioPlayer();
  const statusLabel = useStatusLabel();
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
    // Mockup .pcrumb: primary text link with a back arrow (mirrored in RTL).
    <nav aria-label={t('allTasks')}>
      <Link href="/" className="inline-flex min-h-touch items-center gap-1.5 text-meta font-semibold text-primary no-underline hover:underline">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="rtl:-scale-x-100">
          <path d="M15 18l-6-6 6-6" />
        </svg>
        {t('allTasks')}
      </Link>
    </nav>
  );

  const timeline: TimelineEntry[] = [
    ...activity.map((a) => ({ at: a.at, text: a.text })),
    ...(task ? [{ at: task.createdAt, text: t('created') }] : []),
  ].sort((x, y) => new Date(y.at).getTime() - new Date(x.at).getTime());

  const next = status ? NEXT[status] : undefined;

  const where = task ? (task.unitCode ?? task.location ?? null) : null;
  const place = where ?? task?.title ?? '';

  return (
    <>
      <div className="grid items-start gap-6 @desk:grid-cols-[340px_minmax(0,1fr)]">
        {query.data ? (
          <div className="hidden @desk:sticky @desk:top-[92px] @desk:block">
            <MyTaskList tasks={query.data.tasks} userName={userName} roleLabel={roleLabel} profile={profile} currentId={taskId} className="@desk:max-h-[calc(100dvh-112px)]" />
          </div>
        ) : (
          <div className="hidden @desk:block" />
        )}
        <div className="flex min-w-0 flex-col gap-3.5">
          <div>
            {back}
            <StaffPageHeader
              eyebrow={task ? [task.reference, task.category].filter(Boolean).join(' · ') : undefined}
              title={task?.title ?? tasks('title')}
              subtitle={task ? [where, task.visitWindow].filter(Boolean).join(' · ') || undefined : undefined}
              actions={status ? <Pill tone={statusTone(status)} className="!px-3.5 !py-1.5 !text-meta font-bold">{statusLabel(status)}</Pill> : undefined}
              className="!mb-0 mt-1 !items-start"
            />
          </div>
          {query.isPending && <Skeleton className="h-fab w-full" label={tasks('loading')} />}
          {query.data && !task && <EmptyState>{t('notFound')}</EmptyState>}
          {task && (
            <>
              {status && (
                <JobStepper
                  status={status}
                  labels={{ progress: t('progress'), todo: t('stepTodo'), onTheWay: t('stepOnTheWay'), working: t('stepWorking'), done: t('stepDone') }}
                />
              )}
              {next && (
                // Mockup .nextcard: what to do now, with the one primary action.
                <Card className="flex flex-wrap items-center gap-4 !border-[1.5px] !border-primary-line [background:linear-gradient(135deg,var(--trace-box-bg),var(--surface)_70%)]">
                  <div className="min-w-[220px] flex-1">
                    <span className="mb-1.5 block font-mono text-tab font-semibold uppercase tracking-[0.08em] text-primary">{t('nextStep')}</span>
                    <b className="block font-display text-section font-extrabold tracking-[-0.015em]">
                      {next === 'En route' ? t('headTo', { place }) : t('arrivedAt', { place })}
                    </b>
                    <small className="mt-0.5 block text-small text-muted">{next === 'En route' ? t('headToHint') : t('arrivedHint')}</small>
                    {savedOffline && <p className="mt-1.5 text-small font-semibold text-warning-ink">{t('savedOffline')}</p>}
                  </div>
                  <Button variant="primary" className="w-full gap-2 px-5 @tablet:w-auto" onClick={() => void setStatus(next)}>
                    {next === 'En route' ? t('onMyWay') : t('arrived')}
                    <span aria-hidden="true" className="rtl:-scale-x-100">→</span>
                  </Button>
                </Card>
              )}
              {status === 'In progress' && (
                <>
                  {savedOffline && <p className="text-center text-small font-semibold text-warning-ink">{t('savedOffline')}</p>}
                  <CompletionForm taskId={taskId} />
                </>
              )}
              {status && isDone(status) && (
                // Mockup .nextcard.done: green tint, check mark.
                <Card className="flex items-center gap-4 !border-[color-mix(in_srgb,var(--success)_35%,var(--line))] [background:linear-gradient(135deg,var(--success-soft),var(--surface)_70%)]">
                  <span aria-hidden="true" className="grid h-10 w-10 flex-none place-items-center rounded-full bg-success text-white">
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12l5 5 9-10" />
                    </svg>
                  </span>
                  <div role="status" className="min-w-0 flex-1">
                    <b className="block font-display text-section font-extrabold tracking-[-0.015em]">{status === 'Closed' ? t('closed') : t('awaitingResident')}</b>
                    <small className="mt-0.5 block text-small text-muted">{status === 'Closed' ? t('closedHint') : t('awaitingHint')}</small>
                  </div>
                </Card>
              )}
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
              <Timeline title={t('timeline')} entries={timeline} />
            </>
          )}
        </div>
      </div>
      <Toast message={toast} onDismiss={dismiss} />
    </>
  );
}
