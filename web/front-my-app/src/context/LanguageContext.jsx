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

  // t('a.b') ou t('a.b', { phone: '22…' }) → remplace {phone} dans la traduction
  const t = useCallback(
    (key, vars) => {
      let value = getNested(translations[locale], key);
      if (value === undefined) value = getNested(translations.fr, key) ?? key;
      if (vars && typeof value === 'string') {
        value = value.replace(/\{(\w+)\}/g, (m, name) => (vars[name] !== undefined ? String(vars[name]) : m));
      }
      return value;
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
