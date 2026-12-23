import React, { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { usePortalLogout } from '../../hooks/usePortalLogout';
import { useMe } from '../../context/MeContext';

const BASE = (process.env.REACT_APP_API_URL || 'http://localhost:8000').replace(/\/$/, '');
function toAbsolute(url) {
  if (!url) return null;
  return url.startsWith('http') ? url : `${BASE}${url}`;
}

function UserChevron({ open }) {
  return (
    <svg
      className={`app-header__user-chevron ${open ? 'app-header__user-chevron--open' : ''}`}
      width="18"
      height="20"
      viewBox="0 0 18 20"
      fill="none"
      aria-hidden
    >
      <path
        d="M4.3125 8.65625L9 13.3437L13.6875 8.65625"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function DashboardUserMenu({
  avatarLetter,
  triggerName,
  headTitle,
  headLines = [],
  children,
  clearStorageOnLogout = false,
  institutionName = null,
  institutionLogo = null,
}) {
  const { t } = useLanguage();
  const { me } = useMe();
  const onLogout = usePortalLogout({ clearMedrastyStorage: clearStorageOnLogout });
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const photo = toAbsolute(me?.profile_photo) || null;

  useEffect(() => {
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const handleLogout = () => {
    setOpen(false);
    onLogout();
  };

  return (
    <div className="app-header__user-menu" ref={ref}>
      <button
        type="button"
        className="app-header__user-trigger"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="true"
      >
        {photo ? (
          <img src={photo} alt="" className="app-header__avatar app-header__avatar--photo" aria-hidden />
        ) : (
          <span className="app-header__avatar">{avatarLetter}</span>
        )}
        <span className="app-header__user-name">{triggerName}</span>
        <UserChevron open={open} />
      </button>

      {open && (
        <div className="app-header__user-dropdown" role="menu">
          <div className="app-header__user-dropdown-profile">
            {photo ? (
              <img src={photo} alt="" className="app-header__user-dropdown-avatar app-header__user-dropdown-avatar--photo" aria-hidden />
            ) : (
              <span className="app-header__user-dropdown-avatar" aria-hidden>
                {avatarLetter}
              </span>
            )}
            <div className="app-header__user-dropdown-head">
              <strong>{typeof headTitle === 'string' ? headTitle : ''}</strong>
              {headLines.map((line, i) => (
                <span key={i}>{line}</span>
              ))}
              {(institutionName || institutionLogo) && (
                <div className="app-header__user-institution">
                  {institutionLogo && (
                    <img
                      src={institutionLogo}
                      alt=""
                      className="app-header__user-inst-logo"
                      aria-hidden
                    />
                  )}
                  {institutionName && (
                    <span className="app-header__user-inst-name">
                      {typeof institutionName === 'string' ? institutionName : ''}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {children ? (
            <div
              className="app-header__user-dropdown-body"
              onClick={(e) => {
                if (e.target.closest('a, button.app-header__user-dropdown-item')) {
                  setOpen(false);
                }
              }}
            >
              {children}
            </div>
          ) : null}

          <ul className="app-header__user-dropdown-list app-header__user-dropdown-list--footer">
            <li>
              <button
                type="button"
                className="app-header__user-dropdown-item app-header__user-dropdown-item--logout"
                onClick={handleLogout}
              >
                {t('header.logout')}
              </button>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
