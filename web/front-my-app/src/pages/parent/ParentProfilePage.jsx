import React, { useState } from 'react';
import { useParent } from '../../context/ParentContext';
import { useToast } from '../../context/ToastContext';
import GlassCard from '../../components/GlassCard';
import { ProfileRow } from '../../components/secretary/ProfilePanel';
import { EditIconButton } from '../../components/actions/RowActionButtons';
import ProfileAvatarUpload from '../../components/ProfileAvatarUpload';

export default function ParentProfilePage() {
  const { profile, myChildren, school, updateProfile } = useParent();
  const { addToast } = useToast();

  const [form, setForm] = useState({
    first_name: profile.first_name,
    last_name: profile.last_name,
    phone: profile.phone,
    email: profile.email,
    address: profile.address,
  });
  const [editing, setEditing] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    if (!form.phone.trim()) {
      addToast('Le téléphone est requis pour les urgences.', 'error');
      return;
    }
    updateProfile(form);
    addToast('Profil mis à jour.');
    setEditing(false);
  };

  return (
    <div className="page">
      <header className="page-header">
        <h1>Mon profil</h1>
        <p className="page-header__sub">
          Consultez et mettez à jour vos coordonnées — {school.name}.
        </p>
      </header>

      <div className="two-col-layout">
        <GlassCard className="form-card">
          <ProfileAvatarUpload letter={(profile.first_name || 'P')[0]} storageKey="medrasty_parent_photo" />
          <div className="profile-panel__head" style={{ marginTop: '1rem' }}>
            <h2>Informations personnelles</h2>
            {!editing && <EditIconButton className="btn-icon--primary" onClick={() => setEditing(true)} />}
          </div>

          {editing ? (
            <form className="form-grid" onSubmit={submit}>
              <label className="field">
                <span>Prénom</span>
                <input
                  value={form.first_name}
                  onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Nom</span>
                <input
                  value={form.last_name}
                  onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Téléphone</span>
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Email</span>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </label>
              <label className="field field--full">
                <span>Adresse</span>
                <input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </label>
              <div className="form-actions">
                <button type="submit" className="btn btn--primary">
                  Enregistrer
                </button>
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => {
                    setEditing(false);
                    setForm({
                      first_name: profile.first_name,
                      last_name: profile.last_name,
                      phone: profile.phone,
                      email: profile.email,
                      address: profile.address,
                    });
                  }}
                >
                  Annuler
                </button>
              </div>
            </form>
          ) : (
            <dl className="profile-panel__dl">
              <ProfileRow label="Prénom" value={profile.first_name} />
              <ProfileRow label="Nom" value={profile.last_name} />
              <ProfileRow label="Téléphone" value={profile.phone} />
              <ProfileRow label="Email" value={profile.email || '—'} />
              <ProfileRow label="Adresse" value={profile.address} />
            </dl>
          )}
        </GlassCard>

        <GlassCard>
          <h2 className="card-title">Enfants associés</h2>
          <ul className="news-list">
            {myChildren.map((c) => (
              <li key={c.id}>
                <strong>
                  {c.first_name} {c.last_name}
                </strong>
                <span className="badge badge--muted">{c.section}</span>
              </li>
            ))}
          </ul>
        </GlassCard>
      </div>
    </div>
  );
}
