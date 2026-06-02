import React, { useEffect, useRef, useState } from 'react';
import { LOCALE_LABELS, LOCALES } from '../../i18n/translations';
import { useLanguage } from '../../context/LanguageContext';

const SHORT = { fr: 'FR', en: 'EN', ar: 'AR' };

export default function LanguageSwitcher() {
  const { locale, setLocale, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  return (
    <div className="lang-switcher" ref={ref}>
      <button
        type="button"
        className="app-header__round-btn lang-switcher__btn"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="listbox"
        title={t('header.language')}
      >
        <span className="lang-switcher__code">{SHORT[locale]}</span>
      </button>
      {open && (
        <ul className="lang-switcher__menu" role="listbox" aria-label={t('header.language')}>
          {LOCALES.map((code) => (
            <li key={code}>
              <button
                type="button"
                role="option"
                aria-selected={locale === code}
                className={`lang-switcher__option ${locale === code ? 'lang-switcher__option--active' : ''}`}
                onClick={() => {
                  setLocale(code);
                  setOpen(false);
                }}
              >
                <span className="lang-switcher__short">{SHORT[code]}</span>
                <span>{LOCALE_LABELS[code]}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
