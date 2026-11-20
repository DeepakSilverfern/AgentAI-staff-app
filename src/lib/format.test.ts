import { dayPart, firstName, formatDate, formatDay, formatTime, slaLabel } from './format';

describe('format (Asia/Dubai)', () => {
  it('shows UTC times in Dubai time', () => {
    expect(formatTime('2026-11-18T02:18:00Z')).toBe('06:18');
  });

  it('formats a day like the mockup', () => {
    expect(formatDay('2026-11-21T08:00:00Z')).toBe('Sat 21 Nov');
  });

  it('picks the part of the day in Dubai, not UTC', () => {
    expect(dayPart(new Date('2026-11-18T04:00:00Z'))).toBe('morning'); // 08:00 Dubai
    expect(dayPart(new Date('2026-11-18T09:00:00Z'))).toBe('afternoon'); // 13:00
    expect(dayPart(new Date('2026-11-18T14:00:00Z'))).toBe('evening'); // 18:00
  });

  it('takes the first name', () => {
    expect(firstName('Aisha Rahman')).toBe('Aisha');
    expect(firstName('  Ravi  ')).toBe('Ravi');
  });
});

describe('formatDate', () => {
  it('shows the Dubai calendar date', () => {
    expect(formatDate('2026-09-30T21:00:00Z')).toBe('1 Oct 2026');
  });
});

describe('slaLabel', () => {
  const now = new Date('2026-11-19T08:00:00Z');
  it('counts down in minutes under an hour, then hours, like the backend slaText', () => {
    expect(slaLabel('2026-11-19T08:40:00Z', now)).toEqual({ text: 'Due in 40 min', overdue: false });
    expect(slaLabel('2026-11-19T11:00:00Z', now)).toEqual({ text: 'Due in 3 h', overdue: false });
    expect(slaLabel('2026-11-20T10:00:00Z', now)).toEqual({ text: 'Due in 26 h', overdue: false });
  });

  it('says how late an overdue job is', () => {
    expect(slaLabel('2026-11-19T06:00:00Z', now)).toEqual({ text: 'Overdue by 2 h', overdue: true });
    expect(slaLabel('2026-11-19T07:45:00Z', now)).toEqual({ text: 'Overdue by 15 min', overdue: true });
  });
});
