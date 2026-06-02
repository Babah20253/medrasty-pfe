import type { RoleId } from './roles';

/** Base URL of the CRA dashboard app (front-my-app). */
export const DASHBOARD_BASE_URL =
  process.env.NEXT_PUBLIC_DASHBOARD_URL ?? 'http://localhost:3001';

const DASHBOARD_PATHS: Record<RoleId, string> = {
  'super-admin': '/admin',
  directeur: '/manager',
  secretary: '/secretary',
  supervisor: '/supervisor',
  teacher: '/teacher',
  parent: '/parent',
};

export function getDashboardUrl(roleId: RoleId): string {
  const base = DASHBOARD_BASE_URL.replace(/\/$/, '');
  const path = DASHBOARD_PATHS[roleId];
  return `${base}${path}`;
}
