import React, { useEffect, useRef } from 'react';
import { useMedrasty } from '../context/MedrastyContext';
import { useLanguage } from '../context/LanguageContext';
import { useSidebar } from '../context/SidebarContext';
import { THEME_KEY } from '../store/storageKeys';
import LanguageSwitcher from './header/LanguageSwitcher';
import NotificationButton from './header/NotificationButton';
import ThemeToggleButton from './header/ThemeToggleButton';
import UserMenu from './header/UserMenu';
import { MenuToggleIcon } from './icons/NavIcons';

export default function TopBar({ theme, onThemeToggle }) {
  const { t } = useLanguage();
  const { globalSearch, setGlobalSearch } = useMedrasty();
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

          <div className="app-header__mobile-logo">
            <img
              src={`${process.env.PUBLIC_URL}/images/logo/logo-icon.svg`}
              alt="Medrasty"
              width={32}
              height={32}
            />
            <span className="app-sidebar__brand-label">Medrasty Dashboard</span>
          </div>

          <div className="app-header__search">
            <input
              ref={inputRef}
              type="search"
              placeholder={t('header.searchPlaceholder')}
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
          <UserMenu />
        </div>
      </div>
    </header>
  );
}

export function useTheme() {
  const [theme, setTheme] = React.useState(() => localStorage.getItem(THEME_KEY) || 'light');

  React.useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const toggle = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  return { theme, toggle };
}
