import React from 'react';
import GlassCard from './GlassCard';

export function WizardHeader({ title, subtitle, phase }) {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="page-header__sub">{subtitle}</p>}
      </div>
      {phase && <span className="phase-badge">{phase}</span>}
    </header>
  );
}

export function WizardActions({ onBack, onNext, nextLabel = 'Suivant', backLabel = 'Précédent', nextDisabled }) {
  return (
    <div className="wizard-actions">
      {onBack && (
        <button type="button" className="btn btn--ghost" onClick={onBack}>
          {backLabel}
        </button>
      )}
      {onNext && (
        <button type="button" className="btn btn--primary" onClick={onNext} disabled={nextDisabled}>
          {nextLabel}
        </button>
      )}
    </div>
  );
}

export function FormSection({ title, children }) {
  return (
    <GlassCard className="form-section">
      {title && <h2 className="form-section__title">{title}</h2>}
      {children}
    </GlassCard>
  );
}
