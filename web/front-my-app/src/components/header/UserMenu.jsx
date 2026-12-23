import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useMe } from '../../context/MeContext';
import DashboardUserMenu from './DashboardUserMenu';

export default function UserMenu() {
  const { t } = useLanguage();
  const { me } = useMe();

  const name         = me?.full_name || 'Admin Medrasty';
  const avatarLetter = name[0]?.toUpperCase() || 'A';

  return (
    <DashboardUserMenu
      avatarLetter={avatarLetter}
      triggerName={name}
      headTitle={name}
      headLines={[t('header.superAdmin')]}
      clearStorageOnLogout
    >
      <ul className="app-header__user-dropdown-list">
        <li>
          <Link to="/admin/profile" className="app-header__user-dropdown-item">
            {t('header.profile')}
          </Link>
        </li>
      </ul>
    </DashboardUserMenu>
  );
}
