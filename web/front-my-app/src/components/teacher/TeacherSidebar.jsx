import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useTeacher } from '../../context/TeacherContext';
import { GridIcon } from '../icons/NavIcons';
import DashboardSidebar from '../sidebar/DashboardSidebar';

const ClassIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M2 20h20M4 20V10M20 20V10"/><path d="M12 2 2 8h20L12 2z"/>
    <rect x="8" y="14" width="3" height="6"/><rect x="13" y="14" width="3" height="6"/>
  </svg>
);
const NotebookIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
    <line x1="9" y1="9" x2="15" y2="9"/><line x1="9" y1="13" x2="15" y2="13"/>
  </svg>
);
const BulletinIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
    <polyline points="14 2 14 8 20 8"/>
    <line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="16" y2="17"/>
    <polyline points="10 9 9 9 8 9"/>
  </svg>
);
const MessageIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
  </svg>
);
const ProfileIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
  </svg>
);

export default function TeacherSidebar() {
  const { t } = useLanguage();
  const { school } = useTeacher();
  const isUniversity = school?.type === 'university';

  const navConfig = [
    { key: 'home',     label: t('teacher.nav.home'),      path: '/teacher',         icon: <GridIcon />     },
    { key: 'classes',  label: t('teacher.nav.myClasses'), path: '/teacher/classes', icon: <ClassIcon />    },
    {
      key: 'gradebook',
      label: t('teacher.nav.gradebook'),
      icon: <NotebookIcon />,
      subItems: [
        { label: t('teacher.nav.list'), path: '/teacher/carnets' },
        { label: t('teacher.nav.form'), path: '/teacher/carnets/creer' },
      ],
    },
    {
      key: 'bulletins',
      label: isUniversity ? t('teacher.nav.releves') : t('teacher.nav.bulletins'),
      path: isUniversity ? '/teacher/releves' : '/teacher/bulletins',
      icon: <BulletinIcon />,
    },
    { key: 'messages', label: t('teacher.nav.messages'), path: '/teacher/messages', icon: <MessageIcon /> },
  ];

  const mobileItems = [
    { path: '/teacher',          label: t('teacher.nav.home'),      icon: <GridIcon />     },
    { path: '/teacher/classes',  label: t('teacher.nav.myClasses'), icon: <ClassIcon />    },
    { path: '/teacher/carnets',  label: t('teacher.nav.gradebook'), icon: <NotebookIcon /> },
    { path: '/teacher/messages', label: t('teacher.nav.messages'),  icon: <MessageIcon />  },
    { path: '/teacher/profile',  label: t('teacher.nav.profile'),   icon: <ProfileIcon />  },
    {
      path: isUniversity ? '/teacher/releves' : '/teacher/bulletins',
      label: isUniversity ? t('teacher.nav.releves') : t('teacher.nav.bulletins'),
      icon: <BulletinIcon />,
    },
  ];

  return (
    <DashboardSidebar
      navConfig={navConfig}
      heading={t('teacher.nav.navigation')}
      mobileItems={mobileItems}
      rootPath="/teacher"
    />
  );
}
