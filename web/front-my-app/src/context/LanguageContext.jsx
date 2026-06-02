import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getNested, LOCALES, translations } from '../i18n/translations';
import { LANG_KEY } from '../store/storageKeys';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [locale, setLocale] = useState(() => {
    const saved = localStorage.getItem(LANG_KEY);
    return LOCALES.includes(saved) ? saved : 'fr';
  });

  useEffect(() => {
    localStorage.setItem(LANG_KEY, locale);
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  }, [locale]);

  const t = useCallback(
    (key) => {
      const value = getNested(translations[locale], key);
      if (value !== undefined) return value;
      return getNested(translations.fr, key) ?? key;
    },
    [locale]
  );

  const value = useMemo(
    () => ({
      locale,
      setLocale,
      t,
      isRtl: locale === 'ar',
    }),
    [locale, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
