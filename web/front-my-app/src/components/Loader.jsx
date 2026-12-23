import React from 'react';
import './Loader.css';
import { tr } from '../i18n/tr';

/* Spinner seul — utilisable dans les boutons ou au centre d'une page */
export function Spinner({ size = 35, color = '#5D3FD3' }) {
  return (
    <div
      className="three-body"
      style={{ '--uib-size': `${size}px`, '--uib-color': color }}
    >
      <div className="three-body__dot" />
      <div className="three-body__dot" />
      <div className="three-body__dot" />
    </div>
  );
}

/* Overlay plein écran — affiché pendant le chargement initial */
export default function Loader({ label = tr('common.loading') }) {
  return (
    <div className="loader-overlay">
      <Spinner size={40} color="#5D3FD3" />
      {label && <p className="loader-overlay__label">{label}</p>}
    </div>
  );
}
