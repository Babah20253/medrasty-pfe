import React, { useCallback, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useSidebar } from '../../context/SidebarContext';
import {
  AcademicNavIcon,
  GridIcon,
  HorizontaLDots,
  ListIcon,
  MegaphoneIcon,
  SettingsNavIcon,
  StaffIcon,
  TableIcon,
} from '../icons/NavIcons';

const NAV_CONFIG = [
  { key: 'teacher.nav.home', path: '/teacher', icon: <GridIcon /> },
  { key: 'teacher.nav.classes', path: '/teacher/classes', icon: <AcademicNavIcon /> },
  { key: 'teacher.nav.schedule', path: '/teacher/schedule', icon: <TableIcon /> },
  { key: 'teacher.nav.grades', path: '/teacher/grades', icon: <ListIcon /> },
  { key: 'teacher.nav.homework', path: '/teacher/homework', icon: <StaffIcon /> },
  { key: 'teacher.nav.announcements', path: '/teacher/announcements', icon: <MegaphoneIcon /> },
];

export default function TeacherSidebar() {
  const { t } = useLanguage();
  const { isExpanded, isMobileOpen, isHovered, setIsHovered, closeMobile } = useSidebar();
  const location = useLocation();

  const navItems = useMemo(
    () => NAV_CONFIG.map((item) => ({ ...item, name: t(item.key) })),
    [t]
  );

  const showLabels = isExpanded || isHovered || isMobileOpen;

  const isActive = useCallback(
    (path) => {
      if (path === '/teacher') return location.pathname === '/teacher';
      return location.pathname.startsWith(path);
    },
    [location.pathname]
  );

  const asideClass = [
    'app-sidebar',
    showLabels ? 'app-sidebar--wide' : 'app-sidebar--narrow',
    isMobileOpen ? 'app-sidebar--mobile-open' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <aside
      className={asideClass}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className={`app-sidebar__brand ${!showLabels ? 'app-sidebar__brand--center' : ''}`}>
        <div className="app-sidebar__brand-static">
          <img src={`${process.env.PUBLIC_URL}/images/logo/logo-icon.svg`} alt="Medrasty" width={32} height={32} />
          {showLabels && <span className="app-sidebar__brand-label">Medrasty Dashboard</span>}
        </div>
      </div>

      <div className="app-sidebar__scroll no-scrollbar">
        <nav className="app-sidebar__nav">
          <h2 className={`app-sidebar__heading ${!showLabels ? 'app-sidebar__heading--center' : ''}`}>
            {showLabels ? t('teacher.nav.navigation') : <HorizontaLDots size={24} />}
          </h2>
          <ul className="app-sidebar__menu">
            {navItems.map((nav) => (
              <li key={nav.path}>
                <Link
                  to={nav.path}
                  onClick={closeMobile}
                  className={`menu-item ${isActive(nav.path) ? 'menu-item--active' : 'menu-item--inactive'} ${!showLabels ? 'menu-item--center' : ''}`}
                >
                  <span className={`menu-item__icon ${isActive(nav.path) ? 'menu-item__icon--active' : 'menu-item__icon--inactive'}`}>
                    {nav.icon}
                  </span>
                  {showLabels && <span className="menu-item__text">{nav.name}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="app-sidebar__bottom">
        <Link
          to="/teacher/settings"
          onClick={closeMobile}
          className={`menu-item ${isActive('/teacher/settings') ? 'menu-item--active' : 'menu-item--inactive'} ${!showLabels ? 'menu-item--center' : ''}`}
        >
          <span className={`menu-item__icon ${isActive('/teacher/settings') ? 'menu-item__icon--active' : 'menu-item__icon--inactive'}`}>
            <SettingsNavIcon />
          </span>
          {showLabels && <span className="menu-item__text">Paramètres</span>}
        </Link>
      </div>
    </aside>
  );
}
