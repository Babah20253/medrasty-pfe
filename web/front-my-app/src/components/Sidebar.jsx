import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useSidebar } from '../context/SidebarContext';
import { useIsMobile } from '../hooks/useIsMobile';
import MobileBottomNav from './MobileBottomNav';
import {
  AcademicNavIcon,
  BoxCubeIcon,
  ChevronDownIcon,
  DocumentsNavIcon,
  GridIcon,
  HorizontaLDots,
  InstitutionsNavIcon,
  SettingsNavIcon,
} from './icons/NavIcons';

const ProfileIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
  </svg>
);

const LogNavIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
    <polyline points="14 2 14 8 20 8"/>
    <line x1="8" y1="13" x2="16" y2="13"/>
    <line x1="8" y1="17" x2="12" y2="17"/>
  </svg>
);

const ADMIN_MOBILE_ITEMS = [
  { path: '/admin',                   labelKey: 'ui.nav.mobileHome', icon: <GridIcon /> },
  { path: '/admin/institutions',      labelKey: 'nav.institutions',  icon: <InstitutionsNavIcon /> },
  { path: '/admin/academique-liste',  labelKey: 'nav.academic',      icon: <AcademicNavIcon /> },
  { path: '/admin/documents',         labelKey: 'nav.documents',     icon: <DocumentsNavIcon /> },
  { path: '/admin/profile',           labelKey: 'ui.nav.profile',    icon: <ProfileIcon /> },
];

const NAV_CONFIG = [
  { key: 'nav.home', path: '/admin', icon: <GridIcon /> },
  {
    key: 'nav.institutions',
    icon: <InstitutionsNavIcon />,
    subItems: [
      { key: 'nav.allInstitutions', path: '/admin/institutions' },
      { key: 'nav.createInstitution', path: '/admin/institution' },
    ],
  },
  {
    key: 'nav.academic',
    icon: <AcademicNavIcon />,
    subItems: [
      { key: 'nav.academicList', path: '/admin/academique-liste' },
      { key: 'nav.cycles', path: '/admin/cycles' },
      { key: 'nav.levels', path: '/admin/niveaux' },
    ],
  },
  {
    key: 'nav.university',
    icon: <BoxCubeIcon />,
    subItems: [
      { key: 'nav.departments', path: '/admin/departements' },
      { key: 'nav.modules', path: '/admin/modules' },
      { key: 'nav.modulesList', path: '/admin/modules-liste' },
      { key: 'nav.subjects', path: '/admin/matieres' },
      { key: 'nav.subjectsList', path: '/admin/matieres-liste' },
    ],
  },
  { key: 'nav.documents', path: '/admin/documents', icon: <DocumentsNavIcon /> },
  { key: 'nav.activityLogs', path: '/admin/activity-logs', icon: <LogNavIcon /> },
];

function DesktopAdminSidebar() {
  const { t } = useLanguage();
  const { isExpanded, isMobileOpen, isHovered, setIsHovered, closeMobile } = useSidebar();
  const location = useLocation();
  const [openSubmenu, setOpenSubmenu] = useState(null);
  const [subMenuHeight, setSubMenuHeight] = useState({});
  const subMenuRefs = useRef({});

  const navItems = useMemo(
    () =>
      NAV_CONFIG.map((item) => ({
        ...item,
        name: t(item.key),
        subItems: item.subItems?.map((sub) => ({ ...sub, name: t(sub.key) })),
      })),
    [t]
  );

  const showLabels = isExpanded || isHovered || isMobileOpen;
  const sidebarWide = showLabels;

  const isActive = useCallback((path) => location.pathname === path, [location.pathname]);

  const isSubmenuActive = useCallback(
    (nav) => nav.subItems?.some((sub) => isActive(sub.path)),
    [isActive]
  );

  useEffect(() => {
    let matched = false;
    navItems.forEach((nav, index) => {
      if (isSubmenuActive(nav)) {
        setOpenSubmenu(index);
        matched = true;
      }
    });
    if (!matched) setOpenSubmenu(null);
  }, [location, isSubmenuActive, navItems]);

  useEffect(() => {
    if (openSubmenu !== null) {
      const key = String(openSubmenu);
      const el = subMenuRefs.current[key];
      if (el) {
        setSubMenuHeight((prev) => ({ ...prev, [key]: el.scrollHeight }));
      }
    }
  }, [openSubmenu, showLabels]);

  const toggleSubmenu = (index) => {
    setOpenSubmenu((prev) => (prev === index ? null : index));
  };

  const asideClass = [
    'app-sidebar',
    sidebarWide ? 'app-sidebar--wide' : 'app-sidebar--narrow',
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
      {/* Logo non-cliquable — identique à tous les dashboards */}
      <div className={`app-sidebar__brand ${!showLabels ? 'app-sidebar__brand--center' : ''}`}>
        <div className="app-sidebar__brand-static">
          <img
            className="app-sidebar__logo app-sidebar__logo--light"
            src={`${process.env.PUBLIC_URL}/images/logo/MEDRASTY_LOGO-CLAIRE.png?v=2`}
            alt="Medrasty"
            height={100}
            style={{ maxWidth: '100%' }}
          />
          <img
            className="app-sidebar__logo app-sidebar__logo--dark"
            src={`${process.env.PUBLIC_URL}/images/logo/MEDRASTY_LOGO-SOMBRE.png?v=2`}
            alt="Medrasty"
            height={100}
            style={{ maxWidth: '100%' }}
          />
        </div>
      </div>

      {showLabels && (
        <div className="app-sidebar__dashboard-label">{t('nav.dashboardLabel')}</div>
      )}

      <div className="app-sidebar__scroll no-scrollbar">
        <nav className="app-sidebar__nav">
          <h2 className={`app-sidebar__heading ${!showLabels ? 'app-sidebar__heading--center' : ''}`}>
            {showLabels ? t('nav.navigation') : <HorizontaLDots size={24} />}
          </h2>
          <ul className="app-sidebar__menu">
            {navItems.map((nav, index) => (
              <li key={nav.key}>
                {nav.subItems ? (
                  <>
                    <button
                      type="button"
                      onClick={() => toggleSubmenu(index)}
                      className={`menu-item ${
                        openSubmenu === index || isSubmenuActive(nav)
                          ? 'menu-item--active'
                          : 'menu-item--inactive'
                      } ${!showLabels ? 'menu-item--center' : ''}`}
                    >
                      <span
                        className={`menu-item__icon ${
                          openSubmenu === index || isSubmenuActive(nav)
                            ? 'menu-item__icon--active'
                            : 'menu-item__icon--inactive'
                        }`}
                      >
                        {nav.icon}
                      </span>
                      {showLabels && <span className="menu-item__text">{nav.name}</span>}
                      {showLabels && (
                        <ChevronDownIcon
                          className={`menu-item__chevron ${
                            openSubmenu === index || isSubmenuActive(nav) ? 'menu-item__chevron--open' : ''
                          }`}
                        />
                      )}
                    </button>
                    {showLabels && (
                      <div
                        ref={(el) => { subMenuRefs.current[String(index)] = el; }}
                        className="menu-submenu"
                        style={{
                          height: openSubmenu === index ? `${subMenuHeight[String(index)] || 0}px` : '0px',
                        }}
                      >
                        <ul className="menu-submenu__list">
                          {nav.subItems.map((sub) => (
                            <li key={sub.path}>
                              <Link
                                to={sub.path}
                                onClick={closeMobile}
                                className={`menu-dropdown-item ${
                                  isActive(sub.path) ? 'menu-dropdown-item--active' : 'menu-dropdown-item--inactive'
                                }`}
                              >
                                {sub.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                ) : (
                  <Link
                    to={nav.path}
                    onClick={closeMobile}
                    className={`menu-item ${isActive(nav.path) ? 'menu-item--active' : 'menu-item--inactive'} ${
                      !showLabels ? 'menu-item--center' : ''
                    }`}
                  >
                    <span
                      className={`menu-item__icon ${
                        isActive(nav.path) ? 'menu-item__icon--active' : 'menu-item__icon--inactive'
                      }`}
                    >
                      {nav.icon}
                    </span>
                    {showLabels && <span className="menu-item__text">{nav.name}</span>}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </div>

    </aside>
  );
}

export default function Sidebar() {
  const { t } = useLanguage();
  const isMobile = useIsMobile();
  return isMobile
    ? <MobileBottomNav items={ADMIN_MOBILE_ITEMS.map((it) => ({ ...it, label: t(it.labelKey) }))} rootPath="/admin" />
    : <DesktopAdminSidebar />;
}
