import { render, screen } from '@testing-library/react';
import App from './App';

test('affiche le tableau de bord sans en-tête de page', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: /Institutions récentes/i })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: /Aperçu Medrasty/i })).not.toBeInTheDocument();
});
