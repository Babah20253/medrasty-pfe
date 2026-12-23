import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useTeacher } from '../../context/TeacherContext';

export default function ClassSelector({ className = '' }) {
  const { t } = useLanguage();
  const { classes, selectedClass, setSelectedClassId } = useTeacher();

  if (classes.length <= 1) return null;

  return (
    <div className={`child-selector ${className}`.trim()}>
      <span className="child-selector__label">{t('common.classLabel')}</span>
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
