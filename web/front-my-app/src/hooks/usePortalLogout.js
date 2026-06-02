import { useCallback } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { LANDING_URL } from '../config/appUrls';
import { STORAGE_KEY } from '../store/storageKeys';

/**
 * Quitte le tableau de bord et renvoie vers la page d'accueil (landing).
 */
export function usePortalLogout({ clearMedrastyStorage = false } = {}) {
  const { t } = useLanguage();
  const { addToast } = useToast();

  return useCallback(() => {
    if (clearMedrastyStorage) {
      localStorage.removeItem(STORAGE_KEY);
    }
    addToast(t('header.logoutSuccess'));
    window.location.href = LANDING_URL;
  }, [clearMedrastyStorage, addToast, t]);
}
