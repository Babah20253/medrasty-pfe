import React from 'react';

export default function ComponentCard({ title, desc, children, className = '' }) {
  return (
    <div className={`component-card ${className}`.trim()}>
      <div className="component-card__header">
        <h3>{title}</h3>
        {desc && <p>{desc}</p>}
      </div>
      <div className="component-card__body">{children}</div>
    </div>
  );
}
