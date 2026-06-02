import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import DashboardUserMenu from './DashboardUserMenu';

export default function UserMenu() {
  const { t } = useLanguage();

  return (
    <DashboardUserMenu
      avatarLetter="A"
      triggerName="Admin Medrasty"
      headTitle="Admin Medrasty"
      headLines={[t('header.superAdmin')]}
      clearStorageOnLogout
      photoKey="medrasty_admin_photo"
    >
      <ul className="app-header__user-dropdown-list">
        <li>
          <Link to="/admin/profile" className="app-header__user-dropdown-item">
            {t('header.profile')}
          </Link>
        </li>
        <li>
          <Link to="/admin/settings" className="app-header__user-dropdown-item">
            {t('header.settings')}
          </Link>
        </li>
      </ul>
    </DashboardUserMenu>
  );
}
