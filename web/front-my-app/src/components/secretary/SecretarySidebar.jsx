import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { GridIcon, StaffIcon, UsersIcon } from '../icons/NavIcons';
import DashboardSidebar from '../sidebar/DashboardSidebar';

const ClassIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M2 20h20M4 20V10M20 20V10"/><path d="M12 2 2 8h20L12 2z"/>
    <rect x="8" y="14" width="3" height="6"/><rect x="13" y="14" width="3" height="6"/>
  </svg>
);
const AssignIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
  </svg>
);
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
const MsgIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
  </svg>
);

export default function SecretarySidebar() {
  const { t } = useLanguage();

  const navConfig = [
    { key: 'home', label: t('secretary.nav.home'), path: '/secretary', icon: <GridIcon /> },
    {
      key: 'personnel',
      label: t('secretary.nav.personnel'),
      icon: <StaffIcon />,
      subItems: [
        { label: t('secretary.nav.list'), path: '/secretary/personnel' },
        { label: t('secretary.nav.form'), path: '/secretary/personnel/creer' },
      ],
    },
    {
      key: 'classes',
      label: t('secretary.nav.classes'),
      icon: <ClassIcon />,
      subItems: [
        { label: t('secretary.nav.list'), path: '/secretary/classes' },
        { label: t('secretary.nav.form'), path: '/secretary/classes/creer' },
      ],
    },
    {
      key: 'students',
      label: t('secretary.nav.students'),
      icon: <UsersIcon />,
      subItems: [
        { label: t('secretary.nav.list'), path: '/secretary/eleves' },
        { label: t('secretary.nav.form'), path: '/secretary/eleves/creer' },
        { label: t('secretary.nav.enrollmentForm'), path: '/secretary/enrollment-form' },
        { label: t('secretary.nav.enrollmentLinks') || 'Liens d\'inscription', path: '/secretary/enrollment-links' },
        { label: t('secretary.nav.enrollmentRequests'), path: '/secretary/enrollment-requests' },
      ],
    },
    {
      key: 'affectations',
      label: t('secretary.nav.affectations'),
      icon: <AssignIcon />,
      subItems: [
        { label: t('secretary.nav.list'), path: '/secretary/affectations' },
        { label: t('secretary.nav.form'), path: '/secretary/affectations/creer' },
      ],
    },
    { key: 'activityLogs', label: t('secretary.nav.activityLogs'), path: '/secretary/activity-logs', icon: <LogIcon /> },
    { key: 'messages', label: t('secretary.nav.messages') || 'Messages', path: '/secretary/messages', icon: <MsgIcon /> },
  ];

  const mobileItems = [
    { path: '/secretary',              label: t('secretary.nav.home'),        icon: <GridIcon />    },
    { path: '/secretary/eleves',       label: t('secretary.nav.students'),     icon: <UsersIcon />   },
    { path: '/secretary/classes',      label: t('secretary.nav.classes'),      icon: <ClassIcon />   },
    { path: '/secretary/affectations', label: t('secretary.nav.affectations'), icon: <AssignIcon />  },
    { path: '/secretary/profile',      label: t('secretary.nav.profile'),      icon: <ProfileIcon /> },
  ];

  return (
    <DashboardSidebar
      navConfig={navConfig}
      heading={t('secretary.nav.navigation')}
      mobileItems={mobileItems}
      rootPath="/secretary"
    />
  );
}
