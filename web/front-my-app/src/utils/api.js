import { tr } from '../i18n/tr';

export const BASE = (process.env.REACT_APP_API_URL || 'http://localhost:8000').replace(/\/$/, '');

const KEYS = {
  access: 'medrasty_access',
  refresh: 'medrasty_refresh',
  role: 'medrasty_role',
  school_id: 'medrasty_school_id',
  school_type: 'medrasty_school_type',
  user: 'medrasty_user',
  secretary_scope: 'medrasty_secretary_scope',
};

const LANDING_URL = process.env.REACT_APP_LANDING_URL || 'http://localhost:3000';

function redirectToLogin() {
  Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
  window.location.href = `${LANDING_URL}/connexion`;
}

async function refreshAccessToken() {
  const refresh = localStorage.getItem(KEYS.refresh);
  if (!refresh) return null;
  try {
    const res = await fetch(`${BASE}/api/token/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    localStorage.setItem(KEYS.access, data.access);
    return data.access;
  } catch {
    return null;
  }
}

/** Extrait un message lisible depuis une réponse d'erreur Django DRF */
function extractErrorMessage(err) {
  if (!err || typeof err !== 'object') return tr('ui.errors.unexpected');
  // { detail: "..." }
  if (err.detail) return String(err.detail);
  // { non_field_errors: ["..."] }
  if (Array.isArray(err.non_field_errors) && err.non_field_errors.length)
    return String(err.non_field_errors[0]);
  // { field: ["message"] } ou { field: "message" }
  const values = Object.values(err);
  if (values.length) {
    const first = values[0];
    if (Array.isArray(first) && first.length) return String(first[0]);
    if (typeof first === 'string') return first;
  }
  // Corps vide ou non-JSON (ex: page HTML 500 Django)
  return tr('ui.errors.server');
}

export async function apiFetch(url, options = {}) {
  let token = localStorage.getItem(KEYS.access);

  const isFormData = options.body instanceof FormData;
  const makeRequest = (t) =>
    fetch(`${BASE}${url}`, {
      ...options,
      headers: {
        ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
        ...(t ? { Authorization: `Bearer ${t}` } : {}),
        ...options.headers,
      },
    });

  let res = await makeRequest(token);

  if (res.status === 401) {
    const newToken = await refreshAccessToken();
    if (!newToken) { redirectToLogin(); return null; }
    res = await makeRequest(newToken);
    if (res.status === 401) { redirectToLogin(); return null; }
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const error = new Error(extractErrorMessage(body));
    error.status = res.status;
    error.data = body;
    throw error;
  }

  if (res.status === 204) return null;
  return res.json();
}

export const apiGet    = (url)        => apiFetch(url);
export const apiPost   = (url, body)  => apiFetch(url, { method: 'POST',  body: JSON.stringify(body) });
export const apiPatch  = (url, body)  => apiFetch(url, { method: 'PATCH', body: JSON.stringify(body) });
export const apiDelete = (url)        => apiFetch(url, { method: 'DELETE' });

export async function downloadPdf(path, filename) {
  let token = localStorage.getItem(KEYS.access);
  const makeReq = (t) =>
    fetch(`${BASE}${path}`, { headers: t ? { Authorization: `Bearer ${t}` } : {} });

  let res = await makeReq(token);
  if (res.status === 401) {
    const newToken = await refreshAccessToken();
    if (!newToken) { redirectToLogin(); return; }
    res = await makeReq(newToken);
    if (res.status === 401) { redirectToLogin(); return; }
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const err = new Error(extractErrorMessage(body));
    err.status = res.status;
    throw err;
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** Upload multipart/form-data (pour les images) — Content-Type géré automatiquement */
export async function apiUpload(url, formData, method = 'PATCH') {
  return apiFetch(url, { method, body: formData });
}

export function getStoredRole()     { return localStorage.getItem(KEYS.role); }
export function getStoredSchoolId() {
  const v = localStorage.getItem(KEYS.school_id);
  return v && v !== 'null' && v !== '' ? Number(v) : null;
}
export function getStoredSchoolType() {
  const v = localStorage.getItem(KEYS.school_type);
  return v === 'school' || v === 'university' ? v : null;
}
export function getStoredUser() {
  try { return JSON.parse(localStorage.getItem(KEYS.user)); } catch { return null; }
}
export function isAuthenticated()   { return Boolean(localStorage.getItem(KEYS.access)); }
export function getStoredSecretaryScope() {
  try { return JSON.parse(localStorage.getItem(KEYS.secretary_scope)); } catch { return null; }
}

/** Récupère l'ID utilisateur depuis le token JWT (payload.user_id) */
export function getCurrentUserId() {
  const stored = getStoredUser();
  if (stored?.id) return stored.id;
  try {
    const token = localStorage.getItem(KEYS.access);
    if (!token) return null;
    // JWT utilise Base64URL (- et _ au lieu de + et /) sans padding
    const b64 = token.split('.')[1]
      .replace(/-/g, '+')
      .replace(/_/g, '/')
      .padEnd(Math.ceil(token.split('.')[1].length / 4) * 4, '=');
    const payload = JSON.parse(atob(b64));
    return payload.user_id || null;
  } catch {
    return null;
  }
}
export { redirectToLogin };
