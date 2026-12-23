import React from 'react';
import { useLanguage } from '../context/LanguageContext';

export default function StepIndicator({ steps, current, onStepClick }) {
  const { t } = useLanguage();
  return (
    <nav className="step-indicator" aria-label={t('ui.comp.steps')}>
      {steps.map((step, i) => {
        const num = i + 1;
        const active = num === current;
        const done = num < current;
        const clickable = onStepClick && (done || active);
        return (
          <div
            key={step.id}
            role={clickable ? 'button' : undefined}
            tabIndex={clickable ? 0 : undefined}
            onClick={clickable ? () => onStepClick(num) : undefined}
            onKeyDown={
              clickable
                ? (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onStepClick(num);
                    }
                  }
                : undefined
            }
            className={`step-indicator__item ${active ? 'is-active' : ''} ${done ? 'is-done' : ''} ${clickable ? 'is-clickable' : ''}`}
          >
            <span className="step-indicator__num">{done ? '✓' : num}</span>
            <div>
              <strong>{step.title}</strong>
              {step.desc && <span className="step-indicator__desc">{step.desc}</span>}
            </div>
          </div>
        );
      })}
    </nav>
  );
}
