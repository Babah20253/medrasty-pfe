import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import ActivityLogsView from '../components/ActivityLogsView';

export default function AdminActivityLogsPage() {
  const { t } = useLanguage();
  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('activityLogs.title')}</h1>
          <p className="page-header__sub">{t('activityLogs.subtitle')}</p>
        </div>
      </header>
      <ActivityLogsView role="superadmin" />
    </div>
  );
}
