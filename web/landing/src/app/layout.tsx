import '../styles/global.css';

import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Medrasty — Gestion Scolaire Intelligente',
  description:
    'Plateforme centralisée reliant administration, enseignants, supervision et parents.',
};

const RootLayout = ({ children }: { children: ReactNode }) => (
  <html lang="fr">
    <body>{children}</body>
  </html>
);

export default RootLayout;
