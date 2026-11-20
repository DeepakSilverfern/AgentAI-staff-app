import { safeNext } from './session';

vi.mock('server-only', () => ({}));

describe('safeNext', () => {
  it('keeps same-origin paths', () => {
    expect(safeNext('/approvals?tab=pending')).toBe('/approvals?tab=pending');
  });
  it('rejects off-site and empty values', () => {
    expect(safeNext('https://evil.test')).toBe('/');
    expect(safeNext('//evil.test')).toBe('/');
    expect(safeNext('/\\evil.test')).toBe('/');
    expect(safeNext(null, '/maintenance')).toBe('/maintenance');
  });
});
