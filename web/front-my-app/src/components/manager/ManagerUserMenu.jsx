import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useManager } from '../../context/ManagerContext';
import DashboardUserMenu from '../header/DashboardUserMenu';

export default function ManagerUserMenu() {
  const { t } = useLanguage();
  const { school } = useManager();

  return (
    <DashboardUserMenu
      avatarLetter="D"
      triggerName={school.name}
      headTitle={school.name}
      headLines={[t('manager.header.director')]}
      photoKey="medrasty_manager_photo"
    >
      <ul className="app-header__user-dropdown-list">
        <li>
          <Link to="/manager/profile" className="app-header__user-dropdown-item">
            {t('header.profile')}
          </Link>
        </li>
        <li>
          <Link to="/manager/settings" className="app-header__user-dropdown-item">
            {t('header.settings')}
          </Link>
        </li>
      </ul>
    </DashboardUserMenu>
  );
}
