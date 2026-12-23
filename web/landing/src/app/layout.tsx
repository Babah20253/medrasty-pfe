import '../styles/global.css';

import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ThemeProvider } from '@/components/medrasty/ThemeProvider';
import { LanguageProvider } from '@/components/medrasty/LanguageProvider';

export const metadata: Metadata = {
  title: 'Medrasty — Gestion Scolaire Intelligente',
  description:
    'Plateforme centralisée reliant administration, enseignants, supervision et parents.',
};

const RootLayout = ({ children }: { children: ReactNode }) => (
  <html lang="fr">
    <body>
      <ThemeProvider><LanguageProvider>{children}</LanguageProvider></ThemeProvider>
    </body>
  </html>
);

export default RootLayout;
