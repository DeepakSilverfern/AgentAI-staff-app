'use client';

import { useTranslations } from 'next-intl';
import { useStatusLabel } from '@/hooks/use-status-label';
import { useSeenTaskIds } from '@/hooks/use-seen-tasks';
import type { StaffProfile, StaffTask } from '@/lib/api/types';
import { isNew } from '@/lib/task-tones';
import { usePendingTaskIds } from '@/offline/use-offline-queue';
import { TaskListPanel } from '../task-list-panel';

export interface MyTaskListProps {
  tasks: StaffTask[];
  userName: string;
  roleLabel?: string | null;
  /** GET /v1/me staffProfile; null for an account without one (building and shift state hidden). */
  profile?: StaffProfile | null;
  currentId?: string;
  className?: string;
}

/** TaskListPanel wired to this device's "New" markers, unsynced changes and the translations. Used by My tasks and Task detail. */
export function MyTaskList({ tasks, userName, roleLabel, profile = null, currentId, className }: MyTaskListProps) {
  const t = useTranslations('tasks');
  const seen = useSeenTaskIds();
  const unsynced = usePendingTaskIds();
  const statusLabel = useStatusLabel();
  return (
    <TaskListPanel
      tasks={tasks}
      name={userName}
      // Mockup .sl-me: "HVAC technician · Tower A".
      details={[roleLabel, profile?.building].filter(Boolean).join(' · ') || null}
      onShift={profile?.onShift ?? null}
      currentId={currentId}
      isNew={(task) => seen !== null && isNew(task, seen)}
      unsynced={unsynced}
      statusLabel={statusLabel}
      className={className}
      labels={{
        title: t('title'),
        onShift: t('onShift'),
        offShift: t('offShift'),
        openTab: t('openTab'),
        closedTab: t('closedTab'),
        emptyOpen: t('empty'),
        emptyClosed: t('emptyClosed'),
        completed: t('completed'),
        new: t('new'),
        savedOffline: t('savedOffline'),
      }}
    />
  );
}
