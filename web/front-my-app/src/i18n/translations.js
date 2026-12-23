import { commonTranslations } from './locales/common';
import { managerTranslations } from './locales/manager';
import { secretaryTranslations } from './locales/secretary';
import { parentTranslations } from './locales/parent';
import { teacherTranslations } from './locales/teacher';
import { supervisorTranslations } from './locales/supervisor';
import { uiTranslations } from './locales/ui';

export const LOCALES = ['fr', 'en', 'ar'];
export const LOCALE_LABELS = { fr: 'Français', en: 'English', ar: 'العربية' };

export const translations = {
  fr: { ...commonTranslations.fr, ...managerTranslations.fr, ...secretaryTranslations.fr, ...parentTranslations.fr, ...teacherTranslations.fr, ...supervisorTranslations.fr, ...uiTranslations.fr },
  en: { ...commonTranslations.en, ...managerTranslations.en, ...secretaryTranslations.en, ...parentTranslations.en, ...teacherTranslations.en, ...supervisorTranslations.en, ...uiTranslations.en },
  ar: { ...commonTranslations.ar, ...managerTranslations.ar, ...secretaryTranslations.ar, ...parentTranslations.ar, ...teacherTranslations.ar, ...supervisorTranslations.ar, ...uiTranslations.ar },
};

export function getNested(obj, path) {
  return path.split('.').reduce((acc, key) => acc?.[key], obj);
}
