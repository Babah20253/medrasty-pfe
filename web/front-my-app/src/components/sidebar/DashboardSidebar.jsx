import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSidebar } from '../../context/SidebarContext';
import { ChevronDownIcon, HorizontaLDots } from '../icons/NavIcons';
import { useIsMobile } from '../../hooks/useIsMobile';
import MobileBottomNav from '../MobileBottomNav';

function DesktopDashboardSidebar({ navConfig, heading, rootPath }) {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered, closeMobile } = useSidebar();
  const location = useLocation();
  const [openSubmenu, setOpenSubmenu] = useState(null);
  const [subMenuHeight, setSubMenuHeight] = useState({});
  const subMenuRefs = useRef({});

  const showLabels = isExpanded || isHovered || isMobileOpen;

  const isActive = useCallback(
    (path) => {
      if (path === rootPath) return location.pathname === path;
      return location.pathname === path || location.pathname.startsWith(path + '/');
    },
    [location.pathname, rootPath]
  );

  const isSubmenuActive = useCallback(
    (nav) => nav.subItems?.some((sub) => location.pathname.startsWith(sub.path)),
    [location.pathname]
  );

  useEffect(() => {
    navConfig.forEach((nav, index) => {
      if (isSubmenuActive(nav)) setOpenSubmenu(index);
    });
  }, [location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (openSubmenu !== null) {
      const el = subMenuRefs.current[String(openSubmenu)];
      if (el) setSubMenuHeight((prev) => ({ ...prev, [String(openSubmenu)]: el.scrollHeight }));
    }
  }, [openSubmenu, showLabels]);

  const toggleSubmenu = (index) => setOpenSubmenu((prev) => (prev === index ? null : index));

  const asideClass = [
    'app-sidebar',
    showLabels ? 'app-sidebar--wide' : 'app-sidebar--narrow',
    isMobileOpen ? 'app-sidebar--mobile-open' : '',
  ].filter(Boolean).join(' ');

  return (
    <aside
      className={asideClass}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className={`app-sidebar__brand ${!showLabels ? 'app-sidebar__brand--center' : ''}`}>
        <div className="app-sidebar__brand-static">
          <img
            className="app-sidebar__logo app-sidebar__logo--light"
            src={`${process.env.PUBLIC_URL}/images/logo/MEDRASTY_LOGO-CLAIRE.png?v=2`}
            alt="Medrasty"
            height={90}
            style={{ maxWidth: '100%' }}
          />
          <img
            className="app-sidebar__logo app-sidebar__logo--dark"
            src={`${process.env.PUBLIC_URL}/images/logo/MEDRASTY_LOGO-SOMBRE.png?v=2`}
            alt="Medrasty"
            height={90}
            style={{ maxWidth: '100%' }}
          />
        </div>
      </div>

      <div className="app-sidebar__scroll no-scrollbar">
        <nav className="app-sidebar__nav">
          <h2 className={`app-sidebar__heading ${!showLabels ? 'app-sidebar__heading--center' : ''}`}>
            {showLabels ? heading : <HorizontaLDots size={24} />}
          </h2>
          <ul className="app-sidebar__menu">
            {navConfig.map((nav, index) => (
              <li key={nav.key || nav.path}>
                {nav.subItems ? (
                  <>
                    <button
                      type="button"
                      onClick={() => toggleSubmenu(index)}
                      className={`menu-item ${
                        openSubmenu === index || isSubmenuActive(nav) ? 'menu-item--active' : 'menu-item--inactive'
                      } ${!showLabels ? 'menu-item--center' : ''}`}
                    >
                      <span className={`menu-item__icon ${
                        openSubmenu === index || isSubmenuActive(nav) ? 'menu-item__icon--active' : 'menu-item__icon--inactive'
                      }`}>
                        {nav.icon}
                      </span>
                      {showLabels && <span className="menu-item__text">{nav.label}</span>}
                      {showLabels && (
                        <ChevronDownIcon className={`menu-item__chevron ${
                          openSubmenu === index || isSubmenuActive(nav) ? 'menu-item__chevron--open' : ''
                        }`} />
                      )}
                    </button>
                    {showLabels && (
                      <div
                        ref={(el) => { subMenuRefs.current[String(index)] = el; }}
                        className="menu-submenu"
                        style={{ height: openSubmenu === index ? `${subMenuHeight[String(index)] || 0}px` : '0px' }}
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
                                {sub.label}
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
                    className={`menu-item ${
                      isActive(nav.path) ? 'menu-item--active' : 'menu-item--inactive'
                    } ${!showLabels ? 'menu-item--center' : ''}`}
                  >
                    <span className={`menu-item__icon ${
                      isActive(nav.path) ? 'menu-item__icon--active' : 'menu-item__icon--inactive'
                    }`} style={{ position: 'relative' }}>
                      {nav.icon}
                      {!showLabels && nav.badge && (
                        <span style={{ position: 'absolute', top: -4, insetInlineEnd: -4, minWidth: 16, height: 16, borderRadius: 999, background: '#e53e3e', color: '#fff', fontSize: '0.6rem', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 3px' }}>
                          {nav.badge}
                        </span>
                      )}
                    </span>
                    {showLabels && <span className="menu-item__text">{nav.label}</span>}
                    {showLabels && nav.badge && (
                      <span style={{ marginInlineStart: 'auto', minWidth: 20, height: 20, borderRadius: 999, background: '#e53e3e', color: '#fff', fontSize: '0.7rem', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 5px', flexShrink: 0 }}>
                        {nav.badge}
                      </span>
                    )}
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

export default function DashboardSidebar({ navConfig, heading, mobileItems, rootPath }) {
  const isMobile = useIsMobile();
  return isMobile
    ? <MobileBottomNav items={mobileItems} rootPath={rootPath} />
    : <DesktopDashboardSidebar navConfig={navConfig} heading={heading} rootPath={rootPath} />;
}
