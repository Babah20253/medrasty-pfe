import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useManager } from '../../context/ManagerContext';
import { useLanguage } from '../../context/LanguageContext';
import { useSidebar } from '../../context/SidebarContext';
import LanguageSwitcher from '../header/LanguageSwitcher';
import NotificationButton from '../header/NotificationButton';
import ThemeToggleButton from '../header/ThemeToggleButton';
import { MenuToggleIcon } from '../icons/NavIcons';
import ManagerUserMenu from './ManagerUserMenu';

export default function ManagerTopBar({ theme, onThemeToggle }) {
  const { t } = useLanguage();
  const { globalSearch, setGlobalSearch } = useManager();
  const { isMobileOpen, toggleSidebar, toggleMobileSidebar } = useSidebar();
  const inputRef = useRef(null);

  const handleToggle = () => {
    if (window.innerWidth >= 1024) toggleSidebar();
    else toggleMobileSidebar();
  };

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <header className="app-header">
      <div className="app-header__inner">
        <div className="app-header__row app-header__row--primary">
          <button
            type="button"
            className="app-header__toggle"
            onClick={handleToggle}
            aria-label={t('header.toggleMenu')}
          >
            <MenuToggleIcon open={isMobileOpen} />
          </button>

          <Link to="/manager" className="app-header__mobile-logo">
            <img
              className="app-sidebar__logo app-sidebar__logo--light"
              src={`${process.env.PUBLIC_URL}/images/logo/logo-director.svg`}
              alt="Directeur"
            />
            <img
              className="app-sidebar__logo app-sidebar__logo--dark"
              src={`${process.env.PUBLIC_URL}/images/logo/logo-director-dark.svg`}
              alt="Directeur"
            />
          </Link>

          <div className="app-header__search">
            <input
              ref={inputRef}
              type="search"
              placeholder={t('manager.header.searchPlaceholder')}
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
            />
            <kbd className="app-header__kbd app-header__kbd--desktop">
              <span>⌘</span> <span>K</span>
            </kbd>
          </div>
        </div>

        <div className="app-header__row app-header__row--actions">
          <div className="app-header__tools">
            <LanguageSwitcher />
            <ThemeToggleButton theme={theme} onToggle={onThemeToggle} />
            <NotificationButton />
          </div>
          <ManagerUserMenu />
        </div>
      </div>
    </header>
  );
}
