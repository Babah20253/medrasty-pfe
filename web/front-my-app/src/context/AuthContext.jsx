import React, { createContext, useContext, useEffect, useState } from 'react';
import { isAuthenticated, getStoredRole, getStoredUser, getStoredSchoolId, getStoredSchoolType, redirectToLogin } from '../utils/api';
import { tr } from '../i18n/tr';

const KEYS = {
  access: 'medrasty_access',
  refresh: 'medrasty_refresh',
  role: 'medrasty_role',
  school_id: 'medrasty_school_id',
  school_type: 'medrasty_school_type',
  user: 'medrasty_user',
  secretary_scope: 'medrasty_secretary_scope',
};

/** Lit les tokens depuis les query params de l'URL (envoyés par la page login du landing) */
function consumeUrlTokens() {
  const params = new URLSearchParams(window.location.search);
  const access = params.get('access');
  const refresh = params.get('refresh');
  const role = params.get('role');

  if (access && refresh && role) {
    localStorage.setItem(KEYS.access, access);
    localStorage.setItem(KEYS.refresh, refresh);
    localStorage.setItem(KEYS.role, role);
    const schoolId = params.get('school_id');
    if (schoolId !== null) localStorage.setItem(KEYS.school_id, schoolId);
    const schoolType = params.get('school_type');
    if (schoolType !== null) localStorage.setItem(KEYS.school_type, schoolType);
    const user = params.get('user');
    if (user) localStorage.setItem(KEYS.user, user);
    const secretaryScope = params.get('secretary_scope');
    if (secretaryScope) localStorage.setItem(KEYS.secretary_scope, secretaryScope);
    else localStorage.removeItem(KEYS.secretary_scope);
    // Nettoyer l'URL (enlever les tokens visibles dans la barre d'adresse)
    window.history.replaceState({}, '', window.location.pathname);
    return true;
  }
  return false;
}

const AuthContext = createContext(null);

export function AuthProvider({ children, requiredRole }) {
  const [auth, setAuth] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    // 1. Récupérer les tokens depuis l'URL si présents (vient du landing login)
    consumeUrlTokens();

    // 2. Vérifier l'authentification
    if (!isAuthenticated()) {
      redirectToLogin();
      return;
    }

    const role = getStoredRole();
    const user = getStoredUser();
    const schoolId = getStoredSchoolId();
    const schoolType = getStoredSchoolType();

    // 3. Vérifier le rôle requis
    if (requiredRole && role !== requiredRole) {
      redirectToLogin();
      return;
    }

    setAuth({ role, user, schoolId, schoolType });
    setChecking(false);
  }, [requiredRole]);

  if (checking) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <p style={{ color: '#6b7280', fontSize: '14px' }}>{tr('common.loading')}</p>
      </div>
    );
  }

  return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
