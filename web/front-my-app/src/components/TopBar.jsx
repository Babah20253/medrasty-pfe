import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useSidebar } from '../context/SidebarContext';
import { THEME_KEY } from '../store/storageKeys';
import LanguageSwitcher from './header/LanguageSwitcher';
import ThemeToggleButton from './header/ThemeToggleButton';
import UserMenu from './header/UserMenu';
import { MenuToggleIcon } from './icons/NavIcons';

export default function TopBar({ theme, onThemeToggle }) {
  const { t } = useLanguage();
  const { isMobileOpen, toggleSidebar, toggleMobileSidebar } = useSidebar();

  const handleToggle = () => {
    if (window.innerWidth >= 1024) toggleSidebar();
    else toggleMobileSidebar();
  };

  return (
    <header className="app-header">
      <div className="app-header__inner">
        <div className="app-header__row app-header__row--primary">
          <div className="app-header__mobile-logo">
            <img
              className="app-sidebar__logo app-sidebar__logo--light"
              src={`${process.env.PUBLIC_URL}/images/logo/MEDRASTY_LOGO-CLAIRE.png?v=2`}
              alt="Medrasty"
              height={44}
            />
            <img
              className="app-sidebar__logo app-sidebar__logo--dark"
              src={`${process.env.PUBLIC_URL}/images/logo/MEDRASTY_LOGO-SOMBRE.png?v=2`}
              alt="Medrasty"
              height={44}
            />
          </div>

          <button
            type="button"
            className="app-header__toggle"
            onClick={handleToggle}
            aria-label={t('header.toggleMenu')}
          >
            <svg width="18" height="18" viewBox="0 0 448 512" fill="currentColor" aria-hidden>
              <path d="M16 132h416c8.837 0 16-7.163 16-16V76c0-8.837-7.163-16-16-16H16C7.163 60 0 67.163 0 76v40c0 8.837 7.163 16 16 16zm0 160h416c8.837 0 16-7.163 16-16v-40c0-8.837-7.163-16-16-16H16c-8.837 0-16 7.163-16 16v40c0 8.837 7.163 16 16 16zm0 160h416c8.837 0 16-7.163 16-16v-40c0-8.837-7.163-16-16-16H16c-8.837 0-16 7.163-16 16v40c0 8.837 7.163 16 16 16z"/>
            </svg>
          </button>
        </div>

        <div className="app-header__row app-header__row--actions">
          <div className="app-header__tools">
            <LanguageSwitcher />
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
