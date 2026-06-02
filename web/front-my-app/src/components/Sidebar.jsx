import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useSidebar } from '../context/SidebarContext';
import {
  AcademicNavIcon,
  BoxCubeIcon,
  ChevronDownIcon,
  GridIcon,
  HorizontaLDots,
  InstitutionsNavIcon,
  SettingsNavIcon,
} from './icons/NavIcons';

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
      { key: 'nav.periods', path: '/admin/periodes' },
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
];

export default function Sidebar() {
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
            src={`${process.env.PUBLIC_URL}/images/logo/logo-icon.svg`}
            alt="Medrasty"
            width={32}
            height={32}
          />
          {showLabels && <span className="app-sidebar__brand-label">Medrasty Dashboard</span>}
        </div>
      </div>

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

      {/* Paramètres — toujours visible en bas */}
      <div className="app-sidebar__bottom">
        <Link
          to="/admin/settings"
          onClick={closeMobile}
          className={`menu-item ${isActive('/admin/settings') ? 'menu-item--active' : 'menu-item--inactive'} ${
            !showLabels ? 'menu-item--center' : ''
          }`}
        >
          <span
            className={`menu-item__icon ${
              isActive('/admin/settings') ? 'menu-item__icon--active' : 'menu-item__icon--inactive'
            }`}
          >
            <SettingsNavIcon />
          </span>
          {showLabels && <span className="menu-item__text">Paramètres</span>}
        </Link>
      </div>
    </aside>
  );
}
