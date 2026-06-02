import React from 'react';
import { useTeacher } from '../../context/TeacherContext';

export default function ClassSelector({ className = '' }) {
  const { classes, selectedClass, setSelectedClassId } = useTeacher();

  if (classes.length <= 1) return null;

  return (
    <div className={`child-selector ${className}`.trim()}>
      <span className="child-selector__label">Classe :</span>
      <div className="filter-chips">
        {classes.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`chip ${selectedClass?.id === c.id ? 'chip--active' : ''}`}
            onClick={() => setSelectedClassId(c.id)}
          >
            {c.name}
          </button>
        ))}
      </div>
    </div>
  );
}
