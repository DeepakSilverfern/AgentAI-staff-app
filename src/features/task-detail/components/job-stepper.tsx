import { cn } from '@/lib/cn';
import { isDone } from '@/lib/task-tones';

export interface JobStepperProps {
  status: string;
  labels: { progress: string; todo: string; onTheWay: string; working: string; done: string };
}

/** Which step the job is on, from the backend status (mockup staffDetail: To do, On the way, Working, Done). */
export function jobStep(status: string): number {
  if (isDone(status)) return 4;
  if (status === 'In progress') return 2;
  if (status === 'En route') return 1;
  return 0;
}

/**
 * Job progress (mockup .jstep): four numbered steps joined by lines; done steps green with a check, the current
 * one primary with a soft ring. Step names hide under 760px of shell width, leaving the numbers.
 */
export function JobStepper({ status, labels }: JobStepperProps) {
  const cur = jobStep(status);
  const steps = [labels.todo, labels.onTheWay, labels.working, labels.done];
  return (
    <ol aria-label={labels.progress} className="m-0 flex list-none items-center rounded-card border border-card-border bg-surface px-4.5 py-3.5 shadow-card">
      {steps.map((label, i) => {
        const done = i < cur || (cur === 4 && i === 3);
        const current = !done && i === cur;
        return (
          <li
            key={label}
            aria-current={current ? 'step' : undefined}
            className={cn(
              'relative flex items-center gap-2 text-meta font-semibold',
              i < steps.length - 1 && 'flex-1',
              done ? 'text-ink-2' : current ? 'text-primary' : 'text-muted',
            )}
          >
            <span
              className={cn(
                'grid h-7 w-7 flex-none place-items-center rounded-full border-[1.5px] text-caption',
                done && 'border-success bg-success text-white',
                current && 'border-primary bg-primary text-white shadow-[0_0_0_4px_var(--primary-soft)]',
                !done && !current && 'border-line bg-surface',
              )}
            >
              {done ? '✓' : i + 1}
            </span>
            <span className="sr-only @tablet:not-sr-only">{label}</span>
            {i < steps.length - 1 && (
              <span aria-hidden="true" className={cn('mx-3 h-0.5 flex-1 rounded-full', done ? 'bg-success' : 'bg-line')} />
            )}
          </li>
        );
      })}
    </ol>
  );
}
