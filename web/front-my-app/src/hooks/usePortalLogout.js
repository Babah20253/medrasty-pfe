import { useCallback } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { LANDING_URL } from '../config/appUrls';
import { STORAGE_KEY } from '../store/storageKeys';

const AUTH_KEYS = [
  'medrasty_access',
  'medrasty_refresh',
  'medrasty_role',
  'medrasty_school_id',
  'medrasty_user',
];

export function usePortalLogout({ clearMedrastyStorage = false } = {}) {
  const { t } = useLanguage();
  const { addToast } = useToast();

  return useCallback(() => {
    // Supprime les tokens JWT sauvegardés par la page de login
    AUTH_KEYS.forEach((k) => localStorage.removeItem(k));
    if (clearMedrastyStorage) {
      localStorage.removeItem(STORAGE_KEY);
    }
    addToast(t('header.logoutSuccess'));
    window.location.href = `${LANDING_URL}/connexion`;
  }, [clearMedrastyStorage, addToast, t]);
}
