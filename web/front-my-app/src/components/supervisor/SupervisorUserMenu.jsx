import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useMe } from '../../context/MeContext';
import DashboardUserMenu from '../header/DashboardUserMenu';

const API_BASE = (process.env.REACT_APP_API_URL || 'http://localhost:8000').replace(/\/$/, '');
function toAbs(url) {
  if (!url) return null;
  if (url.startsWith('http') || url.startsWith('data:')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
}

export default function SupervisorUserMenu() {
  const { t } = useLanguage();
  const { me } = useMe();

  const name            = me?.full_name   || 'Surveillant';
  const institutionName = me?.school_name || '';
  const institutionLogo = toAbs(me?.school_logo);
  const avatarLetter    = name[0]?.toUpperCase() || 'S';

  return (
    <DashboardUserMenu
      avatarLetter={avatarLetter}
      triggerName={name}
      headTitle={name}
      headLines={[t('supervisor.header.role')]}
      institutionName={institutionName}
      institutionLogo={institutionLogo}
    >
      <ul className="app-header__user-dropdown-list">
        <li>
          <Link to="/supervisor/profile" className="app-header__user-dropdown-item">
            {t('header.profile')}
          </Link>
        </li>
      </ul>
    </DashboardUserMenu>
  );
}
