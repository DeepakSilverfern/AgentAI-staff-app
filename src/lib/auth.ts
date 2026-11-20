import type { paths } from './api/schema';

/** The signed-in identity, as returned by GET /v1/me. */
export type Me = paths['/v1/me']['get']['responses']['200']['content']['application/json'];
export type Role = Me['roles'][number];

// Own cookie names, so the staff portal and the resident portal can both be signed in on one device.
export const ACCESS_COOKIE = 'rs_staff_access';
export const REFRESH_COOKIE = 'rs_staff_refresh';
/** Matches the backend refresh session lifetime (30 days). */
export const REFRESH_MAX_AGE = 30 * 24 * 60 * 60;

/**
 * Roles that may sign in to the staff portal. Technicians, housekeeping and inspectors all hold the
 * backend's `technician` role with a staff record (GET /v1/staff/me/work-orders needs one).
 */
export const STAFF_ROLES: readonly Role[] = ['technician'];

export function canUseStaffPortal(roles: readonly Role[]): boolean {
  return roles.some((r) => STAFF_ROLES.includes(r));
}

const roleLabels: Partial<Record<Role, string>> = {
  technician: 'Technician',
};

/** "Technician", as shown under the name in the header. */
export function staffRoleLabel(roles: readonly Role[]): string | null {
  const role = STAFF_ROLES.find((r) => roles.includes(r));
  return role ? (roleLabels[role] ?? null) : null;
}

/** Request header the middleware sets with the current path (server layouts use it for ?next=). */
export const PATHNAME_HEADER = 'x-rs-pathname';
