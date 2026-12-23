import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useParent } from '../../context/ParentContext';
import { AcademicNavIcon, GridIcon, MegaphoneIcon, UsersIcon } from '../icons/NavIcons';
import DashboardSidebar from '../sidebar/DashboardSidebar';

const MessageIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
  </svg>
);
const BellIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
    <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
  </svg>
);

const AbsenceIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
    <line x1="16" y1="2" x2="16" y2="6"/>
    <line x1="8" y1="2" x2="8" y2="6"/>
    <line x1="3" y1="10" x2="21" y2="10"/>
    <line x1="9" y1="15" x2="15" y2="15"/>
  </svg>
);

export default function ParentSidebar() {
  const { t } = useLanguage();
  const { unreadNotificationCount, school } = useParent();
  const isUniversity = school?.type === 'university';

  const navConfig = [
    { key: 'home',          label: t('parent.nav.home'),          path: '/parent',               icon: <GridIcon />        },
    !isUniversity && { key: 'children', label: t('parent.nav.children'), path: '/parent/children', icon: <UsersIcon /> },
    { key: 'academic',      label: t('parent.nav.academic'),      path: '/parent/academic',      icon: <AcademicNavIcon /> },
    { key: 'announcements', label: t('parent.nav.announcements'), path: '/parent/announcements', icon: <MegaphoneIcon />   },
    !isUniversity && { key: 'absences', label: t('parent.nav.absences'), path: '/parent/absences', icon: <AbsenceIcon /> },
    {
      key: 'notifications',
      label: t('parent.dashboard.notifications'),
      path: '/parent/notifications',
      icon: <BellIcon />,
      badge: unreadNotificationCount > 0 ? unreadNotificationCount : null,
    },
  ].filter(Boolean);

  return (
    <DashboardSidebar
      navConfig={navConfig}
      heading={t('parent.nav.navigation')}
      mobileItems={navConfig}
      rootPath="/parent"
    />
  );
}
