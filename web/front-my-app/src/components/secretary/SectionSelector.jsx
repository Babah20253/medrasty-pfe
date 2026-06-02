import React from 'react';

/** Sélection des classes / sections — liste verticale avec case à cocher devant chaque classe. */
export default function SectionSelector({ sections, selectedIds, onChange, label = 'Classes / sections associées' }) {
  const toggle = (sectionId) => {
    const id = Number(sectionId);
    const ids = new Set((selectedIds || []).map(Number));
    if (ids.has(id)) ids.delete(id);
    else ids.add(id);
    onChange([...ids]);
  };

  return (
    <div className="field field--full">
      <span>{label}</span>
      {!sections?.length ? (
        <div className="section-check-list section-check-list--empty">
          <p className="text-muted">Aucune classe enregistrée.</p>
        </div>
      ) : (
        <div className="section-check-list" role="group" aria-label={label}>
          {sections.map((section) => {
            const checked = (selectedIds || []).map(Number).includes(section.id);
            return (
              <label
                key={section.id}
                className={`section-check-list__item ${checked ? 'section-check-list__item--checked' : ''}`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggle(section.id)}
                />
                <span>{section.name}</span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function formatSectionNames(sections, ids) {
  if (!ids?.length) return '—';
  return (ids || [])
    .map((id) => sections.find((s) => s.id === id)?.name)
    .filter(Boolean)
    .join(', ') || '—';
}
