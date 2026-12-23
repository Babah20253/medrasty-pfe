import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import GlassCard from '../../components/GlassCard';
import ProfileAvatarUpload from '../../components/ProfileAvatarUpload';
import { apiPatch, getCurrentUserId } from '../../utils/api';
import { defaultInstitutionImage } from '../../utils/institutionImages';
import { useMe } from '../../context/MeContext';
import { useManager } from '../../context/ManagerContext';

const API_BASE = (process.env.REACT_APP_API_URL || 'http://localhost:8000').replace(/\/$/, '');
function toAbs(url) {
  if (!url) return null;
  if (url.startsWith('http') || url.startsWith('data:')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
}

export default function ManagerProfilePage() {
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { me, refreshMe, updateMe } = useMe();
  const { school } = useManager();

  /* Mode édition */
  const [editing, setEditing]   = useState(false);
  const [editName, setEditName] = useState('');
  const [saving, setSaving]     = useState(false);

  const startEdit = () => {
    setEditName(me?.full_name || '');
    setEditing(true);
  };

  const cancelEdit = () => setEditing(false);

  const saveEdit = async () => {
    if (!editName.trim()) { addToast(t('manager.profilePage.errNameRequired'), 'error'); return; }
    setSaving(true);
    try {
      const userId = getCurrentUserId();
      await apiPatch(`/api/accounts/users/${userId}/profile/`, { full_name: editName.trim() });
      updateMe({ full_name: editName.trim() });
      addToast(t('manager.profilePage.toastUpdated'));
      setEditing(false);
    } catch (err) {
      addToast(err?.message || t('manager.profilePage.toastUpdateError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const displayName  = me?.full_name || me?.phone || t('manager.profilePage.roleLabel');
  const avatarLetter = displayName[0].toUpperCase();

  if (!me) {
    return (
      <div className="page">
        <p style={{ color: 'var(--text-muted)', padding: '2rem' }}>{t('manager.profilePage.loading')}</p>
      </div>
    );
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('manager.profilePage.title')}</h1>
          <p className="page-header__sub">{t('manager.profilePage.subtitle')}</p>
        </div>
        {!editing && (
          <button type="button" className="btn btn--primary" onClick={startEdit}>
            {t('manager.profilePage.editBtn')}
          </button>
        )}
      </header>

      <div className="profile-layout">
        {/* ——— Avatar card ——— */}
        <GlassCard className="profile-avatar-card">
          <ProfileAvatarUpload letter={avatarLetter} storageKey="medrasty_manager_photo" />
          <p className="profile-avatar-name">{displayName}</p>
          <span className="badge badge--ok" style={{ marginTop: '0.25rem' }}>
            {t('manager.profilePage.roleLabel')}
          </span>
          {(toAbs(me?.school_logo) || school?.logo) && (
            <img
              src={toAbs(me?.school_logo) || school?.logo}
              alt={me?.school_name || school?.name || ''}
              className="profile-inst-logo"
              onError={(e) => { e.currentTarget.src = defaultInstitutionImage(me?.school_type || school?.type); }}
            />
          )}
          <p className="profile-avatar-inst">{me?.school_name || ''}</p>
        </GlassCard>

        {/* ——— Info / Edit card ——— */}
        <GlassCard className="profile-info-card">
          {editing ? (
            <>
              <h2 className="profile-info-title">{t('manager.profilePage.editTitle')}</h2>
              <div className="form-grid" style={{ marginTop: '1rem' }}>
                <label className="field">
                  <span>{t('manager.profilePage.nameLabel')}</span>
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    autoFocus
                    placeholder={t('manager.profilePage.namePlaceholder')}
                  />
                </label>
              </div>
              <div className="form-actions" style={{ marginTop: '1.25rem' }}>
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={saveEdit}
                  disabled={saving}
                >
                  {saving ? t('manager.profilePage.saving') : t('manager.profilePage.saveBtn')}
                </button>
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={cancelEdit}
                  disabled={saving}
                >
                  {t('manager.profilePage.cancelBtn')}
                </button>
              </div>

              <hr style={{ margin: '1.5rem 0', borderColor: 'var(--border-color, rgba(0,0,0,0.08))' }} />

              <div>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                  {t('manager.profilePage.changePasswordHint')}
                </p>
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => navigate('/manager/changer-mot-de-passe')}
                >
                  {t('manager.profilePage.changePasswordBtn')}
                </button>
              </div>
            </>
          ) : (
            <>
              <h2 className="profile-info-title">{t('manager.profilePage.infoTitle')}</h2>
              <dl className="profile-dl">
                <div className="profile-dl__row">
                  <dt>{t('manager.profilePage.dlName')}</dt>
                  <dd>{me?.full_name || '—'}</dd>
                </div>
                <div className="profile-dl__row">
                  <dt>{t('manager.profilePage.dlPhone')}</dt>
                  <dd style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    {me?.phone || '—'}
                    <button type="button" className="btn btn--ghost btn--sm" style={{ padding: '0.15rem 0.5rem', fontSize: '0.75rem' }} onClick={() => navigate('/manager/changer-telephone')}>
                      {t('manager.profilePage.dlEditPhone')}
                    </button>
                  </dd>
                </div>
                <div className="profile-dl__row">
                  <dt>{t('manager.profilePage.dlRole')}</dt>
                  <dd><span className="badge badge--ok">{t('manager.profilePage.roleLabel')}</span></dd>
                </div>
                <div className="profile-dl__row">
                  <dt>{t('manager.profilePage.dlSchool')}</dt>
                  <dd>{me?.school_name || '—'}</dd>
                </div>
              </dl>
            </>
          )}
        </GlassCard>
      </div>
    </div>
  );
}
