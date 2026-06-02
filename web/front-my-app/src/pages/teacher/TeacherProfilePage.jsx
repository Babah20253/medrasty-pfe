import React, { useState } from 'react';
import { useTeacher } from '../../context/TeacherContext';
import { useToast } from '../../context/ToastContext';
import GlassCard from '../../components/GlassCard';
import { EditIconButton } from '../../components/actions/RowActionButtons';
import { ProfileRow } from '../../components/secretary/ProfilePanel';
import ProfileAvatarUpload from '../../components/ProfileAvatarUpload';

export default function TeacherProfilePage() {
  const { profile, school, classes, updateProfile } = useTeacher();
  const { addToast } = useToast();

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: profile.name,
    phone: profile.phone,
    email: profile.email,
    specialization: profile.specialization,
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
          Données professionnelles et coordonnées — {school.name}.
        </p>
      </header>

      <div className="two-col-layout">
        <GlassCard className="form-card">
          <ProfileAvatarUpload letter={(profile.name || 'E')[0]} storageKey="medrasty_teacher_photo" />
          <div className="profile-panel__head" style={{ marginTop: '1rem' }}>
            <h2>Informations enseignant</h2>
            {!editing && <EditIconButton className="btn-icon--primary" onClick={() => setEditing(true)} />}
          </div>

          {editing ? (
            <form className="form-grid" onSubmit={submit}>
              <label className="field">
                <span>Nom complet</span>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </label>
              <label className="field">
                <span>Spécialisation</span>
                <input
                  value={form.specialization}
                  onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                />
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
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => {
                    setEditing(false);
                    setForm({
                      name: profile.name,
                      phone: profile.phone,
                      email: profile.email,
                      specialization: profile.specialization,
                    });
                  }}
                >
                  Annuler
                </button>
              </div>
            </form>
          ) : (
            <dl className="profile-panel__dl">
              <ProfileRow label="Nom" value={profile.name} />
              <ProfileRow label="Matière principale" value={profile.subject} />
              <ProfileRow label="Spécialisation" value={profile.specialization} />
              <ProfileRow label="Téléphone" value={profile.phone} />
              <ProfileRow label="Email" value={profile.email} />
              <ProfileRow label="Embauche" value={profile.hired_at} />
            </dl>
          )}
        </GlassCard>

        <GlassCard>
          <h3 className="card-title">Classes assignées</h3>
          <ul className="news-list">
            {classes.map((c) => (
              <li key={c.id}>
                <strong>{c.name}</strong>
                <span className="badge badge--muted">{c.subject}</span>
              </li>
            ))}
          </ul>
        </GlassCard>
      </div>
    </div>
  );
}
