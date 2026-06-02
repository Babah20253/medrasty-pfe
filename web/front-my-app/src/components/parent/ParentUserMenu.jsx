import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useParent } from '../../context/ParentContext';
import DashboardUserMenu from '../header/DashboardUserMenu';

export default function ParentUserMenu() {
  const { t } = useLanguage();
  const { profile, school } = useParent();
  const fullName = `${profile.first_name} ${profile.last_name}`;

  return (
    <DashboardUserMenu
      avatarLetter="P"
      triggerName={fullName}
      headTitle={fullName}
      headLines={[t('parent.header.role'), school.name]}
      photoKey="medrasty_parent_photo"
    >
      <ul className="app-header__user-dropdown-list">
        <li>
          <Link to="/parent/profile" className="app-header__user-dropdown-item">
            {t('header.profile')}
          </Link>
        </li>
        <li>
          <Link to="/parent/settings" className="app-header__user-dropdown-item">
            {t('header.settings')}
          </Link>
        </li>
      </ul>
    </DashboardUserMenu>
  );
}
