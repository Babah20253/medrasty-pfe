import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import ActivityLogsView from '../../components/ActivityLogsView';

export default function SecretaryActivityLogsPage() {
  const { t } = useLanguage();
  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('activityLogs.title')}</h1>
          <p className="page-header__sub">{t('activityLogs.subtitleSecretary')}</p>
        </div>
      </header>
      <ActivityLogsView role="secretary" />
    </div>
  );
}
