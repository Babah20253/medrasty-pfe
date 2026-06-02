import React from 'react';
import { useParent } from '../../context/ParentContext';

export default function ChildSelector({ className = '' }) {
  const { myChildren, selectedChild, setSelectedChildId } = useParent();

  if (myChildren.length <= 1) return null;

  return (
    <div className={`child-selector ${className}`.trim()}>
      <span className="child-selector__label">Enfant :</span>
      <div className="filter-chips">
        {myChildren.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`chip ${selectedChild?.id === c.id ? 'chip--active' : ''}`}
            onClick={() => setSelectedChildId(c.id)}
          >
            {c.first_name} {c.last_name}
          </button>
        ))}
      </div>
    </div>
  );
}
