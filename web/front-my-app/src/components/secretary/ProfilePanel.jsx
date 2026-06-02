import React from 'react';
import GlassCard from '../GlassCard';

export default function ProfilePanel({ title, onClose, children }) {
  if (!title && !children) return null;

  return (
    <GlassCard className="profile-panel">
      <div className="profile-panel__head">
        <h2>{title}</h2>
        {onClose && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={onClose}>
            Fermer
          </button>
        )}
      </div>
      <dl className="profile-panel__dl">{children}</dl>
    </GlassCard>
  );
}

export function ProfileRow({ label, value }) {
  return (
    <>
      <dt>{label}</dt>
      <dd>{value ?? '—'}</dd>
    </>
  );
}
