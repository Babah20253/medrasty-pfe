import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useSupervisor } from '../../context/SupervisorContext';

export default function ClassSelector({ className = '' }) {
  const { t } = useLanguage();
  const { supervisedClasses, selectedClass, setSelectedClassId } = useSupervisor();

  if (supervisedClasses.length <= 1) return null;

  return (
    <div className={`child-selector ${className}`.trim()}>
      <span className="child-selector__label">{t('common.classLabel')}</span>
      <div className="filter-chips">
        {supervisedClasses.map((c) => (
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
