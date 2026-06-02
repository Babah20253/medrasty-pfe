import React, { useState } from 'react';
import { useToast } from '../context/ToastContext';
import GlassCard from '../components/GlassCard';
import ProfileAvatarUpload from '../components/ProfileAvatarUpload';

const PROFILE_KEY = 'medrasty_admin_profile';

const loadProfile = () => {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return { name: 'Admin Medrasty', phone: '', role: 'Super Administrateur', institution: 'Medrasty' };
};

function ProfileRow({ label, value }) {
  return (
    <div className="profile-dl__row">
      <dt>{label}</dt>
      <dd>{value || '—'}</dd>
    </div>
  );
}

export default function SuperAdminProfilePage() {
  const { addToast } = useToast();
  const [profile, setProfile] = useState(loadProfile);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(profile);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Le nom est requis.';
    return e;
  };

  const save = () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    const updated = { ...profile, name: form.name.trim() };
    localStorage.setItem(PROFILE_KEY, JSON.stringify(updated));
    setProfile(updated);
    setEditing(false);
    setErrors({});
    addToast('Profil mis à jour avec succès.');
  };

  const cancelEdit = () => {
    setForm(profile);
    setEditing(false);
    setErrors({});
  };

  const avatarLetter = (profile.name || 'A')[0].toUpperCase();

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Mon profil</h1>
          <p className="page-header__sub">Informations du compte Super Administrateur</p>
        </div>
        {!editing && (
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => { setForm(profile); setEditing(true); }}
          >
            Modifier
          </button>
        )}
      </header>

      <div className="profile-layout">
        {/* Avatar card */}
        <GlassCard className="profile-avatar-card">
          <ProfileAvatarUpload letter={avatarLetter} storageKey="medrasty_admin_photo" />
          <p className="profile-avatar-name">{profile.name}</p>
          <span className="badge badge--ok" style={{ marginTop: '0.25rem' }}>{profile.role}</span>
          <p className="profile-avatar-inst">{profile.institution}</p>
        </GlassCard>

        {/* Info card */}
        <GlassCard className="profile-info-card">
          {editing ? (
            <>
              <h2 className="profile-info-title">Modifier le profil</h2>
              <div className="form-grid">
                <label className="field">
                  <span>Nom complet</span>
                  <input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Votre nom complet"
                  />
                  {errors.name && <span className="field-error">{errors.name}</span>}
                </label>
                <label className="field">
                  <span>Téléphone <span className="field-readonly-badge">lecture seule</span></span>
                  <input value={profile.phone || '—'} readOnly disabled />
                </label>
              </div>
              <div className="wizard-actions" style={{ marginTop: '1.25rem' }}>
                <button type="button" className="btn btn--ghost" onClick={cancelEdit}>
                  Annuler
                </button>
                <button type="button" className="btn btn--primary" onClick={save}>
                  Enregistrer
                </button>
              </div>
            </>
          ) : (
            <>
              <h2 className="profile-info-title">Informations personnelles</h2>
              <dl className="profile-dl">
                <ProfileRow label="Nom complet" value={profile.name} />
                <ProfileRow label="Téléphone" value={profile.phone} />
                <div className="profile-dl__row">
                  <dt>Rôle</dt>
                  <dd><span className="badge badge--ok">{profile.role}</span></dd>
                </div>
                <ProfileRow label="Institution" value={profile.institution} />
              </dl>
            </>
          )}
        </GlassCard>
      </div>
    </div>
  );
}
