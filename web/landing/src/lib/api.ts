const BASE = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000').replace(/\/$/, '');

export type AuthUser = {
  id: number;
  phone: string;
  full_name: string;
  profile_photo: string | null;
};

export type ApiRole = 'superadmin' | 'director' | 'secretary' | 'supervisor' | 'teacher' | 'parent';

export type SchoolType = 'school' | 'university' | null;

export type SecretaryScope = {
  scope_type: 'general' | 'specialized';
  is_general: boolean;
  school_cycle?: string | null;
  department_id?: number | null;
  department_name?: string | null;
  specialty_id?: number | null;
  specialty_name?: string | null;
  scope_display: string;
};

export type LoginResponse = {
  access: string;
  refresh: string;
  role: ApiRole;
  school_id: number | null;
  school_type: SchoolType;
  user: AuthUser;
  secretary_scope?: SecretaryScope | null;
};

async function request<T>(url: string, options: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  const data = await res.json();
  if (!res.ok) {
    const message =
      data?.detail ??
      data?.non_field_errors?.[0] ??
      Object.values(data)?.[0] ??
      'Erreur inattendue';
    throw new Error(typeof message === 'string' ? message : JSON.stringify(message));
  }
  return data as T;
}

export const api = {
  login: (phone: string, password: string) =>
    request<LoginResponse>('/api/accounts/login/', {
      method: 'POST',
      body: JSON.stringify({ phone, password }),
    }),

  requestOtp: (phone: string) =>
    request<{ message: string }>('/api/accounts/password-reset/request/', {
      method: 'POST',
      body: JSON.stringify({ phone }),
    }),

  verifyOtp: (phone: string, code: string) =>
    request<{ detail: string }>('/api/accounts/password-reset/verify-otp/', {
      method: 'POST',
      body: JSON.stringify({ phone, code }),
    }),

  confirmReset: (phone: string, code: string, new_password: string) =>
    request<{ detail: string }>('/api/accounts/password-reset/confirm/', {
      method: 'POST',
      body: JSON.stringify({ phone, code, new_password }),
    }),

  refreshToken: (refresh: string) =>
    request<{ access: string }>('/api/token/refresh/', {
      method: 'POST',
      body: JSON.stringify({ refresh }),
    }),
};
