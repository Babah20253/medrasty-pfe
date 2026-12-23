import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { useMe } from '../context/MeContext';
import GlassCard from '../components/GlassCard';
import ProfileAvatarUpload from '../components/ProfileAvatarUpload';
import { apiGet, apiPatch, getCurrentUserId } from '../utils/api';

export default function SuperAdminProfilePage() {
  const { t } = useLanguage();
  const { addToast } = useToast();
  const { refreshMe } = useMe();
  const navigate = useNavigate();

  const userId = getCurrentUserId();
  const [profile, setProfile] = useState({ id: userId, phone: '', full_name: '' });
  const [loadingProfile, setLoadingProfile] = useState(true);

  const [editingName, setEditingName] = useState(false);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!userId) { setLoadingProfile(false); return; }
    apiGet(`/api/accounts/users/${userId}/`)
      .then((data) => {
        if (data) setProfile({ id: data.id, phone: data.phone || '', full_name: data.full_name || '' });
      })
      .catch(() => {})
      .finally(() => setLoadingProfile(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const saveName = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await apiPatch(`/api/accounts/users/${userId}/profile/`, { full_name: name.trim() });
      await refreshMe();
      setProfile((p) => ({ ...p, full_name: name.trim() }));
      addToast(t('profile.nameUpdated'));
      setEditingName(false);
    } catch (err) {
      addToast(err?.message || t('profile.updateError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const displayName  = profile.full_name || profile.phone || 'Super Admin';
  const avatarLetter = displayName[0].toUpperCase();

  if (loadingProfile) {
    return <div className="page"><p style={{ color: 'var(--text-muted)', padding: '2rem' }}>{t('profile.loading')}</p></div>;
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('profile.title')}</h1>
          <p className="page-header__sub">{t('profile.subtitle')}</p>
        </div>
      </header>

      <div className="profile-layout">
        {/* ── Carte avatar ── */}
        <GlassCard className="profile-avatar-card">
          <ProfileAvatarUpload letter={avatarLetter} />
          <p className="profile-avatar-name">{displayName}</p>
          <span className="badge badge--ok" style={{ marginTop: '0.25rem' }}>{t('profile.superAdmin')}</span>
        </GlassCard>

        {/* ── Carte informations ── */}
        <GlassCard className="profile-info-card">
          <h2 className="profile-info-title">{t('profile.personalInfo')}</h2>
          <dl className="profile-dl">

            {/* Nom — inline edit */}
            <div className="profile-dl__row">
              <dt>{t('profile.fullName')}</dt>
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
                    <button type="submit" className="btn btn--primary btn--sm" disabled={saving}>{saving ? t('profile.saving') : t('profile.saveBtn')}</button>
                    <button type="button" className="btn btn--ghost btn--sm" onClick={() => setEditingName(false)} disabled={saving}>{t('common.cancel')}</button>
                  </form>
                ) : (
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    {profile.full_name || '—'}
                    <button type="button" className="btn btn--ghost btn--sm" style={{ padding: '0.15rem 0.5rem', fontSize: '0.75rem' }} onClick={() => { setName(profile.full_name || ''); setEditingName(true); }}>
                      {t('profile.editBtn')}
                    </button>
                  </span>
                )}
              </dd>
            </div>

            {/* Téléphone */}
            <div className="profile-dl__row">
              <dt>{t('common.phone')}</dt>
              <dd style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                {profile.phone || '—'}
                <button type="button" className="btn btn--ghost btn--sm" style={{ padding: '0.15rem 0.5rem', fontSize: '0.75rem' }} onClick={() => navigate('/admin/changer-telephone')}>
                  {t('profile.editBtn')}
                </button>
              </dd>
            </div>

            <div className="profile-dl__row">
              <dt>{t('profile.role')}</dt>
              <dd><span className="badge badge--ok">{t('profile.superAdmin')}</span></dd>
            </div>
          </dl>

          <hr style={{ margin: '1.25rem 0', borderColor: 'var(--border-color,rgba(0,0,0,0.08))' }} />
          <button type="button" className="btn btn--ghost" onClick={() => navigate('/admin/changer-mot-de-passe')}>
            {t('profile.changePassword')}
          </button>
        </GlassCard>
      </div>
    </div>
  );
}
