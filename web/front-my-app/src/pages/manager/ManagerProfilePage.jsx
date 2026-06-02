import React, { useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { useManager } from '../../context/ManagerContext';
import GlassCard from '../../components/GlassCard';
import ProfileAvatarUpload from '../../components/ProfileAvatarUpload';

const PROFILE_KEY = 'medrasty_manager_profile';

const loadProfile = (school) => {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return { name: 'Directeur', phone: '', role: "Directeur d'établissement", institution: school?.name || '' };
};

export default function ManagerProfilePage() {
  const { addToast } = useToast();
  const { school } = useManager();
  const [profile, setProfile] = useState(() => loadProfile(school));
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(profile);
  const [err, setErr] = useState('');

  const save = () => {
    if (!form.name.trim()) { setErr('Le nom est requis.'); return; }
    const updated = { ...profile, name: form.name.trim() };
    localStorage.setItem(PROFILE_KEY, JSON.stringify(updated));
    setProfile(updated);
    setEditing(false);
    setErr('');
    addToast('Profil mis à jour.');
  };

  const avatarLetter = (profile.name || 'D')[0].toUpperCase();

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Mon profil</h1>
          <p className="page-header__sub">Informations du compte Directeur d&apos;établissement</p>
        </div>
        {!editing && (
          <button type="button" className="btn btn--primary" onClick={() => { setForm(profile); setEditing(true); }}>
            Modifier
          </button>
        )}
      </header>

      <div className="profile-layout">
        <GlassCard className="profile-avatar-card">
          <ProfileAvatarUpload letter={avatarLetter} storageKey="medrasty_manager_photo" />
          <p className="profile-avatar-name">{profile.name}</p>
          <span className="badge badge--ok" style={{ marginTop: '0.25rem' }}>{profile.role}</span>
          <p className="profile-avatar-inst">{profile.institution || school?.name}</p>
        </GlassCard>

        <GlassCard className="profile-info-card">
          {editing ? (
            <>
              <h2 className="profile-info-title">Modifier le profil</h2>
              <div className="form-grid">
                <label className="field">
                  <span>Nom complet</span>
                  <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  {err && <span className="field-error">{err}</span>}
                </label>
              </div>
              <div className="wizard-actions" style={{ marginTop: '1.25rem' }}>
                <button type="button" className="btn btn--ghost" onClick={() => { setEditing(false); setErr(''); }}>Annuler</button>
                <button type="button" className="btn btn--primary" onClick={save}>Enregistrer</button>
              </div>
            </>
          ) : (
            <>
              <h2 className="profile-info-title">Informations personnelles</h2>
              <dl className="profile-dl">
                <div className="profile-dl__row"><dt>Nom complet</dt><dd>{profile.name || '—'}</dd></div>
                <div className="profile-dl__row"><dt>Téléphone</dt><dd>{profile.phone || '—'}</dd></div>
                <div className="profile-dl__row"><dt>Rôle</dt><dd><span className="badge badge--ok">{profile.role}</span></dd></div>
                <div className="profile-dl__row"><dt>Établissement</dt><dd>{profile.institution || school?.name || '—'}</dd></div>
              </dl>
            </>
          )}
        </GlassCard>
      </div>
    </div>
  );
}
