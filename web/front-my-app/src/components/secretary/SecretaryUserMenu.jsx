import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useSecretary } from '../../context/SecretaryContext';
import DashboardUserMenu from '../header/DashboardUserMenu';

export default function SecretaryUserMenu() {
  const { t } = useLanguage();
  const { school } = useSecretary();

  return (
    <DashboardUserMenu
      avatarLetter="S"
      triggerName={school.name}
      headTitle={school.name}
      headLines={[t('secretary.header.role')]}
      photoKey="medrasty_secretary_photo"
    >
      <ul className="app-header__user-dropdown-list">
        <li>
          <Link to="/secretary/profile" className="app-header__user-dropdown-item">
            {t('header.profile')}
          </Link>
        </li>
        <li>
          <Link to="/secretary/settings" className="app-header__user-dropdown-item">
            {t('header.settings')}
          </Link>
        </li>
      </ul>
    </DashboardUserMenu>
  );
}
