import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTeacher } from '../../context/TeacherContext';
import { useToast } from '../../context/ToastContext';
import { useMe } from '../../context/MeContext';
import { useLanguage } from '../../context/LanguageContext';
import GlassCard from '../../components/GlassCard';
import ProfileAvatarUpload from '../../components/ProfileAvatarUpload';
import { defaultInstitutionImage } from '../../utils/institutionImages';
import { apiPatch, getCurrentUserId } from '../../utils/api';

const API_BASE = (process.env.REACT_APP_API_URL || 'http://localhost:8000').replace(/\/$/, '');
function toAbs(url) {
  if (!url) return null;
  if (url.startsWith('http') || url.startsWith('data:')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
}

export default function TeacherProfilePage() {
  const { profile, school } = useTeacher();
  const { me, updateMe } = useMe();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [editingName, setEditingName] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [localName, setLocalName] = useState(null);

  const displayName = localName ?? me?.full_name ?? profile.name ?? t('teacher.profilePage.role');

  const saveName = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const userId = getCurrentUserId();
      await apiPatch(`/api/accounts/users/${userId}/profile/`, { full_name: name.trim() });
      setLocalName(name.trim());
      updateMe({ full_name: name.trim() });
      addToast(t('teacher.profilePage.toastNameUpdated'));
      setEditingName(false);
    } catch (err) {
      addToast(err?.message || t('teacher.profilePage.errorUpdate'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const cancelName = () => {
    setName(displayName);
    setEditingName(false);
  };

  const avatarLetter = (displayName[0] || 'P').toUpperCase();

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('teacher.profilePage.title')}</h1>
          <p className="page-header__sub">{t('teacher.profilePage.subtitle')}</p>
        </div>
      </header>

      <div className="profile-layout">

        {/* ── Carte avatar ── */}
        <GlassCard className="profile-avatar-card">
          <ProfileAvatarUpload letter={avatarLetter} />
          <p className="profile-avatar-name">{displayName}</p>
          <span className="badge badge--ok" style={{ marginTop: '0.25rem' }}>{t('teacher.profilePage.role')}</span>
          {toAbs(me?.school_logo) && (
            <img
              src={toAbs(me.school_logo)}
              alt={me?.school_name || school?.name || ''}
              className="profile-inst-logo"
              onError={(e) => { e.currentTarget.src = defaultInstitutionImage(me?.school_type || school?.type); }}
            />
          )}
          <p className="profile-avatar-inst">{me?.school_name || school?.name || ''}</p>
        </GlassCard>

        {/* ── Carte informations ── */}
        <GlassCard className="profile-info-card">
          <h2 className="profile-info-title">{t('teacher.profilePage.personalInfo')}</h2>

          <dl className="profile-dl">

            {/* Nom — inline edit */}
            <div className="profile-dl__row">
              <dt>{t('teacher.profilePage.fullName')}</dt>
              <dd>
                {editingName ? (
                  <form onSubmit={saveName} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <input
                      className="search-input"
                      style={{ flex: 1, minWidth: 0 }}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      autoFocus
                    />
                    <button type="submit" className="btn btn--primary btn--sm" disabled={saving}>
                      {saving ? t('teacher.profilePage.btnSaving') : t('teacher.profilePage.btnSave')}
                    </button>
                    <button type="button" className="btn btn--ghost btn--sm" onClick={cancelName} disabled={saving}>
                      {t('teacher.profilePage.btnCancel')}
                    </button>
                  </form>
                ) : (
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    {displayName}
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      style={{ padding: '0.15rem 0.5rem', fontSize: '0.75rem' }}
                      onClick={() => { setName(displayName); setEditingName(true); }}
                    >
                      {t('teacher.profilePage.btnEdit')}
                    </button>
                  </span>
                )}
              </dd>
            </div>

            <div className="profile-dl__row">
              <dt>{t('teacher.profilePage.phone')}</dt>
              <dd style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                {profile.phone || me?.phone || '—'}
                <button type="button" className="btn btn--ghost btn--sm" style={{ padding: '0.15rem 0.5rem', fontSize: '0.75rem' }} onClick={() => navigate('/teacher/changer-telephone')}>
                  {t('teacher.profilePage.btnEdit')}
                </button>
              </dd>
            </div>
            <div className="profile-dl__row">
              <dt>{t('teacher.profilePage.roleLabel')}</dt>
              <dd><span className="badge badge--ok">{t('teacher.profilePage.role')}</span></dd>
            </div>
            <div className="profile-dl__row">
              <dt>{t('teacher.profilePage.school')}</dt>
              <dd style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {toAbs(me?.school_logo) && (
                  <img
                    src={toAbs(me.school_logo)}
                    alt=""
                    style={{ width: 28, height: 28, objectFit: 'contain', borderRadius: '4px', flexShrink: 0 }}
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                )}
                {me?.school_name || school?.name || '—'}
              </dd>
            </div>
          </dl>

          <hr style={{ margin: '1.25rem 0', borderColor: 'var(--border-color,rgba(0,0,0,0.08))' }} />

          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => navigate('/teacher/changer-mot-de-passe')}
          >
            {t('teacher.profilePage.btnChangePassword')}
          </button>
        </GlassCard>

      </div>
    </div>
  );
}
