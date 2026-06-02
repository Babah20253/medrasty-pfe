import React, { useState } from 'react';
import { useSupervisor } from '../../context/SupervisorContext';
import { useToast } from '../../context/ToastContext';
import GlassCard from '../../components/GlassCard';
import { EditIconButton } from '../../components/actions/RowActionButtons';
import { ProfileRow } from '../../components/secretary/ProfilePanel';
import ProfileAvatarUpload from '../../components/ProfileAvatarUpload';

export default function SupervisorProfilePage() {
  const { profile, school, supervisedClasses, updateProfile } = useSupervisor();
  const { addToast } = useToast();

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: profile.name,
    assignment: profile.assignment,
    shift: profile.shift,
    phone: profile.phone,
    email: profile.email,
  });

  const submit = (e) => {
    e.preventDefault();
    updateProfile(form);
    addToast('Profil mis à jour.');
    setEditing(false);
  };

  return (
    <div className="page">
      <header className="page-header">
        <h1>Mon profil</h1>
        <p className="page-header__sub">
          Données professionnelles — {school.name}.
        </p>
      </header>

      <div className="two-col-layout">
        <GlassCard className="form-card">
          <ProfileAvatarUpload letter={(profile.name || 'S')[0]} storageKey="medrasty_supervisor_photo" />
          <div className="profile-panel__head" style={{ marginTop: '1rem' }}>
            <h2>Informations surveillant</h2>
            {!editing && <EditIconButton className="btn-icon--primary" onClick={() => setEditing(true)} />}
          </div>

          {editing ? (
            <form className="form-grid" onSubmit={submit}>
              <label className="field">
                <span>Nom</span>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </label>
              <label className="field">
                <span>Affectation</span>
                <input
                  value={form.assignment}
                  onChange={(e) => setForm({ ...form, assignment: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Créneau</span>
                <select value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value })}>
                  <option value="Matin">Matin</option>
                  <option value="Après-midi">Après-midi</option>
                  <option value="Journée">Journée</option>
                </select>
              </label>
              <label className="field">
                <span>Téléphone</span>
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </label>
              <label className="field">
                <span>Email</span>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </label>
              <div className="form-actions">
                <button type="submit" className="btn btn--primary">
                  Enregistrer
                </button>
                <button type="button" className="btn btn--ghost" onClick={() => setEditing(false)}>
                  Annuler
                </button>
              </div>
            </form>
          ) : (
            <dl className="profile-panel__dl">
              <ProfileRow label="Nom" value={profile.name} />
              <ProfileRow label="Affectation" value={profile.assignment} />
              <ProfileRow label="Créneau" value={profile.shift} />
              <ProfileRow label="Téléphone" value={profile.phone} />
              <ProfileRow label="Email" value={profile.email} />
              <ProfileRow label="Embauche" value={profile.hired_at} />
            </dl>
          )}
        </GlassCard>

        <GlassCard>
          <h3 className="card-title">Classes supervisées</h3>
          <ul className="news-list">
            {supervisedClasses.map((c) => (
              <li key={c.id}>
                <strong>{c.name}</strong>
                <span className="badge badge--muted">{c.level}</span>
              </li>
            ))}
          </ul>
        </GlassCard>
      </div>
    </div>
  );
}
