/** Times are stored UTC and shown in Asia/Dubai (CLAUDE.md conventions). */
export const TIME_ZONE = 'Asia/Dubai';

function hourInDubai(date: Date): number {
  const h = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: TIME_ZONE }).format(date);
  return Number(h);
}

export type DayPart = 'morning' | 'afternoon' | 'evening';

/** Part of the day in Dubai: morning before 12:00, afternoon before 17:00, then evening. */
export function dayPart(date: Date = new Date()): DayPart {
  const h = hourInDubai(date);
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

/** "06:18" (24-hour, Dubai), as in the request timelines. */
export function formatTime(iso: string | Date, locale = 'en-GB'): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  return new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: TIME_ZONE }).format(d);
}

/** "Sat 21 Nov" (Dubai). */
export function formatDay(iso: string | Date, locale = 'en-GB'): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  return new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', timeZone: TIME_ZONE })
    .format(d)
    .replace(',', '');
}

/** First name for greetings: "Aisha Rahman" -> "Aisha". */
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

/** "1 Oct 2026" (Dubai). */
export function formatDate(iso: string | Date, locale = 'en-GB'): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: TIME_ZONE }).format(d);
}

export interface SlaLabel {
  text: string;
  overdue: boolean;
}

/**
 * "Due in 3 h" / "Overdue by 2 h" / "Due in 40 min" from the due time the backend set. Same wording and
 * rounding as the backend's slaText, worked out on the device so it stays current while offline.
 * The due time itself (the SLA rule) always comes from the backend.
 */
export function slaLabel(dueAt: string | Date, now: Date = new Date()): SlaLabel {
  const due = typeof dueAt === 'string' ? new Date(dueAt) : dueAt;
  const minutes = Math.round((due.getTime() - now.getTime()) / 60_000);
  const span = (value: number) => (value < 60 ? `${value} min` : `${Math.round(value / 60)} h`);
  return minutes < 0 ? { text: `Overdue by ${span(-minutes)}`, overdue: true } : { text: `Due in ${span(minutes)}`, overdue: false };
}
