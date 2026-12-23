import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSecretary } from '../../context/SecretaryContext';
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

export default function SecretaryProfilePage() {
  const { school } = useSecretary();
  const navigate = useNavigate();
  const { me, updateMe } = useMe();
  const { addToast } = useToast();
  const { t } = useLanguage();

  const [editingName, setEditingName] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  // État local prioritaire : mis à jour instantanément après save, indépendant du contexte
  const [localName, setLocalName] = useState(null);

  const displayName  = localName ?? me?.full_name ?? me?.phone ?? t('secretary.profilePage.role');
  const avatarLetter = (displayName[0] || 'S').toUpperCase();

  const startEdit = () => { setName(displayName); setEditingName(true); };
  const cancelEdit = () => setEditingName(false);

  const saveName = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const userId = getCurrentUserId();
      await apiPatch(`/api/accounts/users/${userId}/profile/`, { full_name: name.trim() });
      // Mise à jour locale immédiate (ne peut pas être écrasée par un re-fetch)
      setLocalName(name.trim());
      // Mise à jour du contexte global (topbar, user menu…)
      updateMe({ full_name: name.trim() });
      addToast(t('secretary.profilePage.nameSaved'));
      setEditingName(false);
    } catch (err) {
      addToast(err?.message || t('secretary.profilePage.saveError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('secretary.profilePage.title')}</h1>
          <p className="page-header__sub">{t('secretary.profilePage.subtitle')}</p>
        </div>
      </header>

      <div className="profile-layout">
        <GlassCard className="profile-avatar-card">
          <ProfileAvatarUpload letter={avatarLetter} />
          <p className="profile-avatar-name">{displayName}</p>
          <span className="badge badge--ok" style={{ marginTop: '0.25rem' }}>{t('secretary.profilePage.role')}</span>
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

        <GlassCard className="profile-info-card">
          <h2 className="profile-info-title">{t('secretary.profilePage.personalInfo')}</h2>
          <dl className="profile-dl">

            {/* Nom — inline edit */}
            <div className="profile-dl__row">
              <dt>{t('secretary.profilePage.fullName')}</dt>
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
                      {saving ? t('secretary.profilePage.saving') : t('secretary.profilePage.saveBtn')}
                    </button>
                    <button type="button" className="btn btn--ghost btn--sm" onClick={cancelEdit} disabled={saving}>
                      {t('common.cancel')}
                    </button>
                  </form>
                ) : (
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    {displayName}
                    <button type="button" className="btn btn--ghost btn--sm" style={{ padding: '0.15rem 0.5rem', fontSize: '0.75rem' }} onClick={startEdit}>
                      {t('secretary.profilePage.editName')}
                    </button>
                  </span>
                )}
              </dd>
            </div>

            <div className="profile-dl__row">
              <dt>{t('secretary.profilePage.phone')}</dt>
              <dd style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                {me?.phone || '—'}
                <button type="button" className="btn btn--ghost btn--sm" style={{ padding: '0.15rem 0.5rem', fontSize: '0.75rem' }} onClick={() => navigate('/secretary/changer-telephone')}>
                  {t('secretary.profilePage.editName')}
                </button>
              </dd>
            </div>
            <div className="profile-dl__row">
              <dt>{t('secretary.profilePage.roleLabel')}</dt>
              <dd><span className="badge badge--ok">{t('secretary.profilePage.role')}</span></dd>
            </div>
            <div className="profile-dl__row">
              <dt>{t('secretary.profilePage.institution')}</dt>
              <dd>{me?.school_name || school?.name || '—'}</dd>
            </div>
          </dl>
          <hr style={{ margin: '1.25rem 0', borderColor: 'var(--border-color,rgba(0,0,0,0.08))' }} />
          <button type="button" className="btn btn--ghost" onClick={() => navigate('/secretary/changer-mot-de-passe')}>
            {t('secretary.profilePage.changePassword')}
          </button>
        </GlassCard>
      </div>
    </div>
  );
}
