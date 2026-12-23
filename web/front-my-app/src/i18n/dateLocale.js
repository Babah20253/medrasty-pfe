import { LANG_KEY } from '../store/storageKeys';

// Locale utilisée pour formater dates et nombres selon la langue choisie.
// Arabe : noms de mois en arabe mais chiffres latins (0-9), comme d'usage en Mauritanie.
const MAP = { fr: 'fr-FR', en: 'en-GB', ar: 'ar-u-nu-latn' };

export function dateLocale() {
  const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(LANG_KEY) : null;
  return MAP[saved] || MAP.fr;
}
