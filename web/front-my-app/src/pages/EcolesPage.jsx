import React from 'react';
import InstitutionsTablePage from './InstitutionsTablePage';
import { useLanguage } from '../context/LanguageContext';

export default function EcolesPage() {
  const { t } = useLanguage();
  return <InstitutionsTablePage type="school" title={t('ui.inst.schools')} />;
}
