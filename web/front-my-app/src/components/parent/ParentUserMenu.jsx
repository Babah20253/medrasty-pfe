import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useMe } from '../../context/MeContext';
import { useParent } from '../../context/ParentContext';
import DashboardUserMenu from '../header/DashboardUserMenu';

const API_BASE = (process.env.REACT_APP_API_URL || 'http://localhost:8000').replace(/\/$/, '');
function toAbs(url) {
  if (!url) return null;
  if (url.startsWith('http') || url.startsWith('data:')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
}

const RoleBadge = ({ label, color, bg }) => (
  <span style={{
    display: 'inline-block',
    padding: '0.12rem 0.55rem',
    borderRadius: '4px',
    background: bg,
    color,
    fontWeight: 700,
    fontSize: '0.68rem',
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
    lineHeight: 1.5,
  }}>
    {label}
  </span>
);

export default function ParentUserMenu() {
  const { t } = useLanguage();
  const { me } = useMe();
  const { school } = useParent();
  const isUniversity = school?.type === 'university';

  const name            = me?.full_name   || 'Parent';
  const institutionName = me?.school_name || '';
  const institutionLogo = toAbs(me?.school_logo);
  const avatarLetter    = name[0]?.toUpperCase() || 'P';

  const roleLabel = isUniversity
    ? <RoleBadge label={t('parent.brandUniv')} color="#465fff" bg="rgba(70,95,255,0.12)" />
    : <RoleBadge label={t('parent.brand')} color="#12b76a" bg="rgba(18,183,106,0.1)" />;

  return (
    <DashboardUserMenu
      avatarLetter={avatarLetter}
      triggerName={name}
      headTitle={name}
      headLines={[roleLabel]}
      institutionName={institutionName}
      institutionLogo={institutionLogo}
    >
      <ul className="app-header__user-dropdown-list">
        <li>
          <Link to="/parent/profile" className="app-header__user-dropdown-item">
            {t('header.profile')}
          </Link>
        </li>
      </ul>
    </DashboardUserMenu>
  );
}
