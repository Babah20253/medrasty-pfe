import React, { useEffect, useRef, useState } from 'react';
import { useMedrasty } from '../../context/MedrastyContext';

export default function UniversitySelect({ value, onChange }) {
  const { institutions } = useMedrasty();
  const universities = institutions.filter((i) => i.type === 'university');

  const selected = universities.find((u) => u.id === value) || null;
  const [query, setQuery] = useState(selected?.name || '');
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const filtered = universities.filter((u) =>
    u.name.toLowerCase().includes(query.toLowerCase()) ||
    u.code.toLowerCase().includes(query.toLowerCase())
  );

  /* Fermer si clic extérieur */
  useEffect(() => {
    const onDoc = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  /* Sync label quand la valeur change depuis l'extérieur */
  useEffect(() => {
    if (!value) { setQuery(''); return; }
    const u = universities.find((u) => u.id === value);
    if (u) setQuery(u.name);
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  const select = (u) => {
    setQuery(u.name);
    setOpen(false);
    onChange(u.id);
  };

  const clear = () => {
    setQuery('');
    setOpen(false);
    onChange(null);
  };

  return (
    <div className="search-select" ref={containerRef}>
      <label className="field field--univ-select">
        <span>Université</span>
        <div className="search-select__control">
          <input
            className="search-select__input"
            type="text"
            value={query}
            placeholder="Rechercher une université..."
            onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)}
            autoComplete="off"
          />
          {value && (
            <button
              type="button"
              className="search-select__clear"
              onClick={clear}
              title="Effacer"
            >
              ×
            </button>
          )}
        </div>
      </label>

      {open && (
        <div className="search-select__dropdown">
          {filtered.length === 0 ? (
            <p className="search-select__empty">Aucune université trouvée.</p>
          ) : (
            filtered.map((u) => (
              <div
                key={u.id}
                className={`search-select__option ${u.id === value ? 'search-select__option--active' : ''}`}
                onMouseDown={() => select(u)}
              >
                <span className="search-select__option-logo">{u.logo || '🎓'}</span>
                <span>
                  <strong>{u.name}</strong>
                  <span className="search-select__option-code"> — {u.code}</span>
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
