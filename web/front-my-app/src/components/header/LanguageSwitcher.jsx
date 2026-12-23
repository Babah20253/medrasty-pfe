import React, { useEffect, useRef, useState } from 'react';
import { LOCALE_LABELS, LOCALES } from '../../i18n/translations';
import { useLanguage } from '../../context/LanguageContext';

const FLAGS = {
  fr: 'https://flagcdn.com/w80/fr.png',
  en: 'https://flagcdn.com/w80/gb.png',
  ar: 'https://flagcdn.com/w80/sa.png',
};

const FlagImg = ({ code, size = 'sm' }) => (
  <img src={FLAGS[code]} alt="" aria-hidden className={`lang-pill__flag lang-pill__flag--${size}`} />
);

const Chevron = () => (
  <svg className="lang-pill__chevron" width="14" height="14" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

export default function LanguageSwitcher() {
  const { locale, setLocale, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <div className={`lang-switcher lang-pill${open ? ' lang-pill--open' : ''}`} ref={ref}>
      <button
        type="button"
        className="lang-pill__btn"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="listbox"
        title={t('header.language')}
      >
        <FlagImg code={locale} />
        <span className="lang-pill__label">{LOCALE_LABELS[locale]}</span>
        <Chevron />
      </button>

      {open && (
        <ul className="lang-pill__menu" role="listbox" aria-label={t('header.language')}>
          {LOCALES.map((code) => (
            <li key={code}>
              <button
                type="button"
                role="option"
                aria-selected={locale === code}
                className={`lang-pill__option${locale === code ? ' lang-pill__option--active' : ''}`}
                onClick={() => { setLocale(code); setOpen(false); }}
              >
                <FlagImg code={code} size="lg" />
                <span>{LOCALE_LABELS[code]}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
