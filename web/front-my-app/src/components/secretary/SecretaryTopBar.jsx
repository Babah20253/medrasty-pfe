import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useSecretary } from '../../context/SecretaryContext';
import { useLanguage } from '../../context/LanguageContext';
import { useSidebar } from '../../context/SidebarContext';
import LanguageSwitcher from '../header/LanguageSwitcher';
import NotificationButton from '../header/NotificationButton';
import ThemeToggleButton from '../header/ThemeToggleButton';
import { MenuToggleIcon } from '../icons/NavIcons';
import SecretaryUserMenu from './SecretaryUserMenu';

export default function SecretaryTopBar({ theme, onThemeToggle }) {
  const { t } = useLanguage();
  const { globalSearch, setGlobalSearch } = useSecretary();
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

          <Link to="/secretary" className="app-header__mobile-logo app-sidebar__brand-lockup">
            <img
              src={`${process.env.PUBLIC_URL}/images/logo/logo-icon.svg`}
              alt=""
              width={32}
              height={32}
              aria-hidden
            />
            <span className="app-sidebar__brand-label">{t('secretary.brand')}</span>
          </Link>

          <div className="app-header__search">
            <input
              ref={inputRef}
              type="search"
              placeholder={t('secretary.header.searchPlaceholder')}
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
          <SecretaryUserMenu />
        </div>
      </div>
    </header>
  );
}
