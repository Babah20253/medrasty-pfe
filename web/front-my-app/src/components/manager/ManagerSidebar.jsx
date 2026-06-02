import React, { useCallback, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useSidebar } from '../../context/SidebarContext';
import {
  AcademicNavIcon,
  CalendarCheckIcon,
  GridIcon,
  HorizontaLDots,
  MegaphoneIcon,
  SettingsNavIcon,
  StaffIcon,
  UsersIcon,
} from '../icons/NavIcons';

const NAV_CONFIG = [
  { key: 'manager.nav.home', path: '/manager', icon: <GridIcon /> },
  { key: 'manager.nav.students', path: '/manager/eleves', icon: <UsersIcon /> },
  { key: 'manager.nav.staff', path: '/manager/personnel', icon: <StaffIcon /> },
  { key: 'manager.nav.classes', path: '/manager/classes', icon: <AcademicNavIcon /> },
  { key: 'manager.nav.attendance', path: '/manager/presence', icon: <CalendarCheckIcon /> },
  { key: 'manager.nav.announcements', path: '/manager/annonces', icon: <MegaphoneIcon /> },
];

export default function ManagerSidebar() {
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
      if (path === '/manager') return location.pathname === '/manager';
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
            {showLabels ? t('manager.nav.navigation') : <HorizontaLDots size={24} />}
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
          to="/manager/settings"
          onClick={closeMobile}
          className={`menu-item ${isActive('/manager/settings') ? 'menu-item--active' : 'menu-item--inactive'} ${!showLabels ? 'menu-item--center' : ''}`}
        >
          <span className={`menu-item__icon ${isActive('/manager/settings') ? 'menu-item__icon--active' : 'menu-item__icon--inactive'}`}>
            <SettingsNavIcon />
          </span>
          {showLabels && <span className="menu-item__text">Paramètres</span>}
        </Link>
      </div>
    </aside>
  );
}
