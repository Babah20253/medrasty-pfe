import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useParent } from '../../context/ParentContext';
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

export default function ParentProfilePage() {
  const { myChildren, school } = useParent();
  const { me, updateMe } = useMe();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const isUniversity = (me?.school_type || school?.type) === 'university';

  const [editingName, setEditingName] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [localName, setLocalName] = useState(null);

  const displayName  = localName ?? me?.full_name ?? me?.phone ?? t('parent.profilePage.roleLabel');
  const avatarLetter = (displayName[0] || 'P').toUpperCase();

  const startEdit = () => { setName(displayName); setEditingName(true); };
  const cancelEdit = () => setEditingName(false);

  const saveName = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const userId = getCurrentUserId();
      await apiPatch(`/api/accounts/users/${userId}/profile/`, { full_name: name.trim() });
      setLocalName(name.trim());
      updateMe({ full_name: name.trim() });
      addToast(t('parent.profilePage.toastNameUpdated'));
      setEditingName(false);
    } catch (err) {
      addToast(err?.message || t('parent.profilePage.toastUpdateError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('parent.profilePage.title')}</h1>
          <p className="page-header__sub">
            {t('parent.profilePage.subtitle')} — {me?.school_name || school?.name || ''}
          </p>
        </div>
      </header>

      <div className="profile-layout">
        {/* ── Colonne gauche : avatar + institution ── */}
        <GlassCard className="profile-avatar-card">
          <ProfileAvatarUpload letter={avatarLetter} />
          <p className="profile-avatar-name">{displayName}</p>
          <span className="badge badge--ok" style={{ marginTop: '0.25rem' }}>{t('parent.profilePage.roleLabel')}</span>

          {toAbs(me?.school_logo) && (
            <img
              src={toAbs(me.school_logo)}
              alt={me?.school_name || school?.name || ''}
              className="profile-inst-logo"
              onError={(e) => {
                e.currentTarget.src = defaultInstitutionImage(me?.school_type || school?.type);
              }}
            />
          )}
          <p className="profile-avatar-inst">{me?.school_name || school?.name || ''}</p>
        </GlassCard>

        {/* ── Colonne droite : informations ── */}
        <GlassCard className="profile-info-card">
          <h2 className="profile-info-title">{t('parent.profilePage.infoTitle')}</h2>
          <dl className="profile-dl">

            {/* Nom complet — édition inline */}
            <div className="profile-dl__row">
              <dt>{t('parent.profilePage.fullName')}</dt>
              <dd>
                {editingName ? (
                  <form
                    onSubmit={saveName}
                    style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}
                  >
                    <input
                      className="search-input"
                      style={{ flex: 1, minWidth: 0 }}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      autoFocus
                    />
                    <button type="submit" className="btn btn--primary btn--sm" disabled={saving}>
                      {saving ? t('parent.profilePage.saving') : t('parent.profilePage.saveBtn')}
                    </button>
                    <button type="button" className="btn btn--ghost btn--sm" onClick={cancelEdit} disabled={saving}>
                      {t('parent.profilePage.cancelBtn')}
                    </button>
                  </form>
                ) : (
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    {me?.full_name || '—'}
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      style={{ padding: '0.15rem 0.5rem', fontSize: '0.75rem' }}
                      onClick={startEdit}
                    >
                      {t('parent.profilePage.editBtn')}
                    </button>
                  </span>
                )}
              </dd>
            </div>

            {/* Téléphone */}
            <div className="profile-dl__row">
              <dt>{t('parent.profilePage.phone')}</dt>
              <dd style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                {me?.phone || '—'}
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  style={{ padding: '0.15rem 0.5rem', fontSize: '0.75rem' }}
                  onClick={() => navigate('/parent/changer-telephone')}
                >
                  {t('parent.profilePage.editBtn')}
                </button>
              </dd>
            </div>

            <div className="profile-dl__row">
              <dt>{t('parent.profilePage.role')}</dt>
              <dd><span className="badge badge--ok">{t('parent.profilePage.roleLabel')}</span></dd>
            </div>

            <div className="profile-dl__row">
              <dt>{t('parent.profilePage.school')}</dt>
              <dd>{me?.school_name || school?.name || '—'}</dd>
            </div>

            {/* Enfants associés — école uniquement */}
            {!isUniversity && myChildren.length > 0 && (
              <div className="profile-dl__row">
                <dt>{t('parent.profilePage.children')}</dt>
                <dd>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    {myChildren.map((c) => (
                      <span key={c.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <strong>{c.first_name} {c.last_name}</strong>
                        {c.class_name && (
                          <span className="badge badge--muted">{c.class_name}</span>
                        )}
                      </span>
                    ))}
                  </div>
                </dd>
              </div>
            )}
          </dl>

          <hr style={{ margin: '1.25rem 0', borderColor: 'var(--border-color,rgba(0,0,0,0.08))' }} />
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => navigate('/parent/changer-mot-de-passe')}
          >
            {t('parent.profilePage.changePassword')}
          </button>
        </GlassCard>
      </div>
    </div>
  );
}
