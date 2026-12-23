import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { EyeIcon, PenIcon, TrashIcon, FileIcon } from '../icons/ActionIcons';

export function RowActions({ children, className = 'row-actions' }) {
  return <div className={className}>{children}</div>;
}

export function ViewIconButton({ onClick, label, className = '' }) {
  const { t } = useLanguage();
  const handleClick = (e) => {
    e.stopPropagation();
    onClick?.(e);
  };

  return (
    <button
      type="button"
      className={`btn-icon btn-icon--view ${className}`.trim()}
      onClick={handleClick}
      aria-label={label ?? t('common.view')}
      title={label ?? t('common.view')}
    >
      <EyeIcon size={17} />
    </button>
  );
}

export function EditIconButton({ onClick, label, className = '' }) {
  const { t } = useLanguage();
  const aria = label ?? t('institutions.edit');

  const handleClick = (e) => {
    e.stopPropagation();
    onClick?.(e);
  };

  return (
    <button
      type="button"
      className={`btn-icon btn-icon--edit ${className}`.trim()}
      onClick={handleClick}
      aria-label={aria}
      title={aria}
    >
      <PenIcon size={17} />
    </button>
  );
}

export function DeleteIconButton({ onClick, label, className = '' }) {
  const { t } = useLanguage();
  const aria = label ?? t('institutions.delete');

  const handleClick = (e) => {
    e.stopPropagation();
    onClick?.(e);
  };

  return (
    <button
      type="button"
      className={`btn-icon btn-icon--delete ${className}`.trim()}
      onClick={handleClick}
      aria-label={aria}
      title={aria}
    >
      <TrashIcon size={17} />
    </button>
  );
}

export function DocsIconButton({ onClick, label, className = '' }) {
  const handleClick = (e) => {
    e.stopPropagation();
    onClick?.(e);
  };
  return (
    <button
      type="button"
      className={`btn-icon btn-icon--view ${className}`.trim()}
      onClick={handleClick}
      aria-label={label ?? 'Documents'}
      title={label ?? 'Documents'}
    >
      <FileIcon size={17} />
    </button>
  );
}

export function ActiveToggleButton({ active, onClick, label }) {
  const { t } = useLanguage();
  const aria = label ?? (active ? t('institutions.deactivate') : t('institutions.activate'));

  const handleClick = (e) => {
    e.stopPropagation();
    onClick?.(e);
  };

  return (
    <button
      type="button"
      className={`action-toggle ${active ? 'action-toggle--on' : ''}`}
      onClick={handleClick}
      role="switch"
      aria-checked={active}
      aria-label={aria}
      title={aria}
    >
      <span className="action-toggle__track">
        <span className="action-toggle__thumb" />
      </span>
    </button>
  );
}
