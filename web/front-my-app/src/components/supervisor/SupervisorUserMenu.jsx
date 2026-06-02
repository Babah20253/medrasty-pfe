import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useSupervisor } from '../../context/SupervisorContext';
import DashboardUserMenu from '../header/DashboardUserMenu';

export default function SupervisorUserMenu() {
  const { t } = useLanguage();
  const { profile, school } = useSupervisor();

  return (
    <DashboardUserMenu
      avatarLetter="S"
      triggerName={profile.name}
      headTitle={profile.name}
      headLines={[t('supervisor.header.role'), school.name]}
      photoKey="medrasty_supervisor_photo"
    >
      <ul className="app-header__user-dropdown-list">
        <li>
          <Link to="/supervisor/profile" className="app-header__user-dropdown-item">
            {t('header.profile')}
          </Link>
        </li>
        <li>
          <Link to="/supervisor/settings" className="app-header__user-dropdown-item">
            {t('header.settings')}
          </Link>
        </li>
      </ul>
    </DashboardUserMenu>
  );
}
