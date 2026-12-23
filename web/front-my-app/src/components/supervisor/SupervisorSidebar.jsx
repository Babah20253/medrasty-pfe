import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { GridIcon, MegaphoneIcon } from '../icons/NavIcons';
import { getStoredSchoolType } from '../../utils/api';
import DashboardSidebar from '../sidebar/DashboardSidebar';

const AbsenceIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
    <circle cx="9" cy="7" r="4"/>
    <line x1="17" y1="8" x2="23" y2="14"/>
    <line x1="23" y1="8" x2="17" y2="14"/>
  </svg>
);
const BellIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
    <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
  </svg>
);
const ProfileIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
    <circle cx="12" cy="7" r="4"/>
  </svg>
);

const isUniversityType = getStoredSchoolType() === 'university';

export default function SupervisorSidebar() {
  const { t } = useLanguage();

  const allItems = [
    { key: 'home',          label: t('supervisor.nav.home'),          path: '/supervisor',               icon: <GridIcon />,        schoolOnly: false },
    { key: 'absences',      label: t('supervisor.nav.absences'),      path: '/supervisor/absences',      icon: <AbsenceIcon />,     schoolOnly: true  },
    { key: 'annonces',      label: t('supervisor.nav.annonces'),      path: '/supervisor/annonces',      icon: <MegaphoneIcon />,   schoolOnly: false },
    { key: 'notifications', label: t('supervisor.nav.notifications'), path: '/supervisor/notifications', icon: <BellIcon />,        schoolOnly: false },
    { key: 'profile',       label: t('supervisor.nav.profile'),       path: '/supervisor/profile',       icon: <ProfileIcon />,     schoolOnly: false },
  ];

  const navConfig   = allItems.filter((item) => !isUniversityType || !item.schoolOnly);
  const mobileItems = navConfig;

  return (
    <DashboardSidebar
      navConfig={navConfig}
      heading={t('supervisor.nav.navigation')}
      mobileItems={mobileItems}
      rootPath="/supervisor"
    />
  );
}
