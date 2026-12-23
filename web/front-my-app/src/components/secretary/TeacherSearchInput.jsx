import React, { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';

const BASE = (process.env.REACT_APP_API_URL || 'http://localhost:8000').replace(/\/$/, '');
function toAbs(url) {
  if (!url) return null;
  if (url.startsWith('http') || url.startsWith('data:')) return url;
  return `${BASE}${url.startsWith('/') ? '' : '/'}${url}`;
}

function displayName(item) {
  return item?.name || item?.full_name || item?.phone || '?';
}

function Avatar({ photo, name }) {
  const src = toAbs(photo);
  const letter = (name || '?')[0].toUpperCase();
  return src ? (
    <img
      src={src}
      alt={name}
      className="teacher-search__avatar teacher-search__avatar--photo"
      onError={(e) => { e.currentTarget.style.display = 'none'; }}
    />
  ) : (
    <span className="teacher-search__avatar">{letter}</span>
  );
}

export default function TeacherSearchInput({ teachers = [], value, onChange, placeholder }) {
  const { t } = useLanguage();
  placeholder = placeholder ?? t('ui.search.byNameOrPhone');
  const [query, setQuery]       = useState('');
  const [open, setOpen]         = useState(false);
  const [selected, setSelected] = useState(null);
  const containerRef            = useRef(null);

  /* Sync si value change depuis l'extérieur (ex: reset du formulaire) */
  useEffect(() => {
    if (!value) { setSelected(null); setQuery(''); }
  }, [value]);

  /* Fermer si clic extérieur */
  useEffect(() => {
    const onDoc = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const filtered = query.trim().length === 0
    ? []
    : teachers.filter((t) => {
        const q = query.toLowerCase();
        return (
          displayName(t).toLowerCase().includes(q) ||
          (t.phone || '').includes(q)
        );
      }).slice(0, 8);

  const select = (teacher) => {
    setSelected(teacher);
    setQuery('');
    setOpen(false);
    onChange(teacher);
  };

  const clear = () => {
    setSelected(null);
    setQuery('');
    setOpen(false);
    onChange(null);
  };

  return (
    <div className="teacher-search" ref={containerRef}>
      {selected ? (
        /* ——— Professeur sélectionné ——— */
        <div className="teacher-search__selected">
          <Avatar photo={selected.profile_photo} name={selected.name} />
          <div className="teacher-search__selected-info">
            <strong>{displayName(selected)}</strong>
            <span>{selected.phone}</span>
          </div>
          <button type="button" className="teacher-search__clear" onClick={clear} title={t('common.change')}>✕</button>
        </div>
      ) : (
        /* ——— Champ de saisie ——— */
        <input
          className="teacher-search__input"
          type="text"
          value={query}
          placeholder={placeholder}
          autoComplete="off"
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => { if (query.trim()) setOpen(true); }}
        />
      )}

      {/* ——— Dropdown résultats ——— */}
      {open && filtered.length > 0 && (
        <ul className="teacher-search__dropdown">
          {filtered.map((t) => (
            <li
              key={t.id}
              className="teacher-search__option"
              onMouseDown={() => select(t)}
            >
              <Avatar photo={t.profile_photo} name={displayName(t)} />
              <div className="teacher-search__option-info">
                <strong>{displayName(t)}</strong>
                <span>{t.phone}</span>
              </div>
            </li>
          ))}
        </ul>
      )}

      {open && query.trim().length > 0 && filtered.length === 0 && (
        <div className="teacher-search__empty">{t('ui.search.noTeacher')}</div>
      )}
    </div>
  );
}
