import { getNested, LOCALES, translations } from './translations';
import { LANG_KEY } from '../store/storageKeys';

/**
 * Traduction hors composant React (contextes, utils) : lit la langue courante dans localStorage.
 * Dans les composants, préférer `const { t } = useLanguage()` qui se met à jour au changement de langue.
 */
export function tr(key, vars) {
  const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(LANG_KEY) : null;
  const locale = LOCALES.includes(saved) ? saved : 'fr';
  let value = getNested(translations[locale], key);
  if (value === undefined) value = getNested(translations.fr, key) ?? key;
  if (vars && typeof value === 'string') {
    value = value.replace(/\{(\w+)\}/g, (m, name) => (vars[name] !== undefined ? String(vars[name]) : m));
  }
  return value;
}
