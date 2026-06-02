import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import InstitutionsTablePage from './InstitutionsTablePage';

export default function AllInstitutionsPage() {
  const { t } = useLanguage();

  return (
    <InstitutionsTablePage
      title={t('institutions.title')}
      subtitle={t('institutions.subtitle')}
      registryTitle={t('institutions.registryTitle')}
      registryDesc={t('institutions.registryDesc')}
      emptyMessage={t('institutions.empty')}
      showType
    />
  );
}
