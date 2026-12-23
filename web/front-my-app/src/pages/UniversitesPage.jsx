import React from 'react';
import InstitutionsTablePage from './InstitutionsTablePage';
import { useLanguage } from '../context/LanguageContext';

export default function UniversitesPage() {
  const { t } = useLanguage();
  return <InstitutionsTablePage type="university" title={t('ui.inst.universities')} />;
}
