import { canUseStaffPortal, staffRoleLabel } from './auth';

describe('auth', () => {
  it('lets technicians in and keeps residents and office roles out', () => {
    expect(canUseStaffPortal(['technician'])).toBe(true);
    expect(canUseStaffPortal(['resident_tenant'])).toBe(false);
    expect(canUseStaffPortal(['concierge'])).toBe(false);
    expect(canUseStaffPortal([])).toBe(false);
  });

  it('labels the staff role', () => {
    expect(staffRoleLabel(['technician'])).toBe('Technician');
    expect(staffRoleLabel(['concierge'])).toBeNull();
  });
});
