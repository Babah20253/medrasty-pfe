import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useMe } from '../../context/MeContext';
import { useSecretary } from '../../context/SecretaryContext';
import DashboardUserMenu from '../header/DashboardUserMenu';

const API_BASE = (process.env.REACT_APP_API_URL || 'http://localhost:8000').replace(/\/$/, '');
function toAbs(url) {
  if (!url) return null;
  if (url.startsWith('http') || url.startsWith('data:')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
}

export default function SecretaryUserMenu() {
  const { t } = useLanguage();
  const { me } = useMe();
  const { school } = useSecretary();

  const name            = me?.full_name   || t('activityLogs.role_secretary');
  const institutionName = me?.school_name || school?.name || '';
  const institutionLogo = toAbs(me?.school_logo) || null;
  const avatarLetter    = name[0]?.toUpperCase() || 'S';

  return (
    <DashboardUserMenu
      avatarLetter={avatarLetter}
      triggerName={name}
      headTitle={name}
      headLines={[t('secretary.brand')]}
      institutionName={institutionName}
      institutionLogo={institutionLogo}
    >
      <ul className="app-header__user-dropdown-list">
        <li>
          <Link to="/secretary/profile" className="app-header__user-dropdown-item">
            {t('header.profile')}
          </Link>
        </li>
      </ul>
    </DashboardUserMenu>
  );
}
