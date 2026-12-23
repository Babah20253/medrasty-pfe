import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { GridIcon, StaffIcon } from '../icons/NavIcons';
import DashboardSidebar from '../sidebar/DashboardSidebar';

const ProfileIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
  </svg>
);
const LogIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
    <polyline points="14 2 14 8 20 8"/>
    <line x1="8" y1="13" x2="16" y2="13"/>
    <line x1="8" y1="17" x2="12" y2="17"/>
  </svg>
);
const EnrollIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
  </svg>
);
const RequestsIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
    <circle cx="9" cy="7" r="4"/>
    <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
    <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
  </svg>
);
const StatsIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <line x1="18" y1="20" x2="18" y2="10"/>
    <line x1="12" y1="20" x2="12" y2="4"/>
    <line x1="6"  y1="20" x2="6"  y2="14"/>
    <line x1="2"  y1="20" x2="22" y2="20"/>
  </svg>
);

export default function ManagerSidebar() {
  const { t } = useLanguage();

  const navConfig = [
    { key: 'home', label: t('manager.nav.home'), path: '/manager', icon: <GridIcon /> },
    {
      key: 'secretaires',
      label: t('manager.nav.secretaires'),
      icon: <StaffIcon />,
      subItems: [
        { label: t('manager.nav.list'),             path: '/manager/secretaires' },
        { label: t('manager.nav.createSecretaire'), path: '/manager/secretaires/creer' },
      ],
    },
    { key: 'stats', label: t('ui.nav.stats'), path: '/manager/statistiques', icon: <StatsIcon /> },
    { key: 'activityLogs', label: t('manager.nav.activityLogs'), path: '/manager/activity-logs', icon: <LogIcon /> },
    { key: 'enrollmentForm', label: t('manager.nav.enrollmentForm'), path: '/manager/enrollment-form', icon: <EnrollIcon /> },
    { key: 'enrollmentRequests', label: t('manager.nav.enrollmentRequests'), path: '/manager/enrollment-requests', icon: <RequestsIcon /> },
  ];

  const mobileItems = [
    { path: '/manager',             label: t('manager.nav.home'),        icon: <GridIcon /> },
    { path: '/manager/secretaires', label: t('manager.nav.secretaires'), icon: <StaffIcon /> },
    { path: '/manager/profile',     label: t('manager.nav.profile'),     icon: <ProfileIcon /> },
  ];

  return (
    <DashboardSidebar
      navConfig={navConfig}
      heading={t('manager.nav.navigation')}
      mobileItems={mobileItems}
      rootPath="/manager"
    />
  );
}
