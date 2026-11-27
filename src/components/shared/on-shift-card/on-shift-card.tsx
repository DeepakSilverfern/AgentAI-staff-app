import { Pill } from '@/components/ui/pill';

export interface OnShiftCardProps {
  /** Signed-in technician, e.g. "Ravi Kumar". */
  name: string;
  /** Role and base when the backend provides them, e.g. "Technician · Tower A". */
  details?: string | null;
  /** The backend's on-shift state: true green "On shift", false plain "Off shift", null/undefined no pill. */
  onShift?: boolean | null;
  labels: { title: string; offShift?: string };
}

/** Initials for the avatar: first letters of the first and last words. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return ((words[0]?.[0] ?? '') + (words.length > 1 ? (words.at(-1)?.[0] ?? '') : '')).toUpperCase();
}

/** Head of the task list (mockup .sl-me): avatar, name, role and building, and the green "On shift" pill. */
export function OnShiftCard({ name, details, onShift, labels }: OnShiftCardProps) {
  return (
    <div className="flex items-center gap-2.5 border-b border-line-2 px-4 pb-3.5 pt-4">
      <span aria-hidden="true" className="paint-avatar grid h-avatar w-avatar flex-none place-items-center rounded-full text-label font-bold text-white">
        {initials(name)}
      </span>
      <div className="min-w-0 flex-1">
        <b className="block truncate text-body">{name}</b>
        {details && <small className="block truncate text-caption text-muted">{details}</small>}
      </div>
      {onShift === true && (
        <Pill tone="success" className="before:h-[7px] before:w-[7px] before:rounded-full before:bg-success before:content-['']">
          {labels.title}
        </Pill>
      )}
      {onShift === false && labels.offShift && <Pill>{labels.offShift}</Pill>}
    </div>
  );
}
