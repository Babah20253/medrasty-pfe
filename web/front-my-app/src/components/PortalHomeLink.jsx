import React from 'react';
import { LANDING_URL } from '../config/appUrls';

/**
 * Lien vers la page d'accueil publique (Next.js landing).
 */
export default function PortalHomeLink({ children, className = '', onClick }) {
  return (
    <a href={LANDING_URL} className={className} onClick={onClick}>
      {children}
    </a>
  );
}
