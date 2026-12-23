import type { ApiRole, AuthUser, SchoolType, SecretaryScope } from './api';

const KEYS = {
  access: 'medrasty_access',
  refresh: 'medrasty_refresh',
  role: 'medrasty_role',
  school_id: 'medrasty_school_id',
  school_type: 'medrasty_school_type',
  user: 'medrasty_user',
  secretary_scope: 'medrasty_secretary_scope',
} as const;

export function saveSession(
  access: string,
  refresh: string,
  role: ApiRole,
  schoolId: number | null,
  schoolType: SchoolType,
  user: AuthUser,
  secretaryScope?: SecretaryScope | null,
) {
  localStorage.setItem(KEYS.access, access);
  localStorage.setItem(KEYS.refresh, refresh);
  localStorage.setItem(KEYS.role, role);
  localStorage.setItem(KEYS.school_id, String(schoolId));
  localStorage.setItem(KEYS.school_type, String(schoolType));
  localStorage.setItem(KEYS.user, JSON.stringify(user));
  if (secretaryScope) {
    localStorage.setItem(KEYS.secretary_scope, JSON.stringify(secretaryScope));
  } else {
    localStorage.removeItem(KEYS.secretary_scope);
  }
}

export function getAccessToken(): string | null {
  return localStorage.getItem(KEYS.access);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(KEYS.refresh);
}

export function getRole(): ApiRole | null {
  return localStorage.getItem(KEYS.role) as ApiRole | null;
}

export function getUser(): AuthUser | null {
  const raw = localStorage.getItem(KEYS.user);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function clearSession() {
  Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
}

/** Map Django role → RoleId used by getDashboardUrl */
export function roleToRoleId(role: ApiRole): string {
  const map: Record<ApiRole, string> = {
    superadmin: 'super-admin',
    director: 'directeur',
    secretary: 'secretary',
    supervisor: 'supervisor',
    teacher: 'teacher',
    parent: 'parent',
  };
  return map[role];
}
