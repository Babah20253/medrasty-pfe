import React, { useMemo, useState } from 'react';
import { useSecretary } from '../../context/SecretaryContext';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import ConfirmDialog from '../../components/ConfirmDialog';
import ProfilePanel, { ProfileRow } from '../../components/secretary/ProfilePanel';
import SectionSelector, { formatSectionNames } from '../../components/secretary/SectionSelector';
import { DeleteIconButton, EditIconButton } from '../../components/actions/RowActionButtons';

const EMPTY = {
  name: '',
  subject: '',
  specialization: '',
  phone: '',
  email: '',
  hired_at: new Date().toISOString().slice(0, 10),
  section_ids: [],
};

export default function SecretaryTeachersPage() {
  const { teachers, sections, globalSearch, addTeacher, updateTeacher, deleteTeacher } = useSecretary();
  const { addToast } = useToast();

  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  const q = globalSearch.trim().toLowerCase();

  const rows = useMemo(() => {
    if (!q) return teachers;
    return teachers.filter((t) => {
      const hay = `${t.name} ${t.subject} ${t.specialization} ${t.email}`.toLowerCase();
      return hay.includes(q);
    });
  }, [teachers, q]);

  const selected = teachers.find((t) => t.id === selectedId);

  const reset = () => {
    setForm(EMPTY);
    setEditId(null);
  };

  const submit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      addToast('Le nom est requis.', 'error');
      return;
    }
    if (editId) {
      updateTeacher(editId, form);
      addToast('Fiche enseignant mise à jour.');
    } else {
      addTeacher(form);
      addToast('Enseignant ajouté.');
    }
    reset();
  };

  const columns = [
    { key: 'name', label: 'Nom' },
    { key: 'subject', label: 'Matière' },
    {
      key: 'sections',
      label: 'Classes',
      render: (r) => formatSectionNames(sections, r.section_ids),
    },
    { key: 'specialization', label: 'Spécialisation' },
    { key: 'phone', label: 'Téléphone' },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="table-actions">
          <button type="button" className="btn btn--sm btn--ghost" onClick={() => setSelectedId(r.id)}>
            Profil
          </button>
          <EditIconButton
            onClick={() => {
              setEditId(r.id);
              setForm({
                name: r.name,
                subject: r.subject,
                specialization: r.specialization,
                phone: r.phone,
                email: r.email,
                hired_at: r.hired_at,
                section_ids: [...(r.section_ids || [])],
              });
            }}
          />
          <DeleteIconButton onClick={() => setDeleteId(r.id)} />
        </div>
      ),
    },
  ];

  return (
    <div className="page">
      <header className="page-header">
        <h1>Gestion des enseignants</h1>
        <p className="page-header__sub">
          Saisie et mise à jour des données du corps enseignant.
        </p>
      </header>

      <div className="registry-layout">
        <div className="registry-layout__main">
          <GlassCard className="form-card">
            <h2>{editId ? 'Modifier l\'enseignant' : 'Nouvel enseignant'}</h2>
            <form className="form-grid" onSubmit={submit}>
              <label className="field">
                <span>Nom complet</span>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </label>
              <label className="field">
                <span>Matière</span>
                <input
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                />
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
              <label className="field">
                <span>Date d&apos;embauche</span>
                <input
                  type="date"
                  value={form.hired_at}
                  onChange={(e) => setForm({ ...form, hired_at: e.target.value })}
                />
              </label>
              <SectionSelector
                sections={sections}
                selectedIds={form.section_ids}
                onChange={(section_ids) => setForm({ ...form, section_ids })}
              />
              <div className="form-actions">
                <button type="submit" className="btn btn--primary">
                  {editId ? 'Enregistrer' : 'Ajouter'}
                </button>
                {editId && (
                  <button type="button" className="btn btn--ghost" onClick={reset}>
                    Annuler
                  </button>
                )}
              </div>
            </form>
          </GlassCard>

          <DataTable columns={columns} rows={rows} emptyMessage="Aucun enseignant." />
        </div>

        {selected && (
          <ProfilePanel title={`Profil — ${selected.name}`} onClose={() => setSelectedId(null)}>
            <ProfileRow label="Matière" value={selected.subject} />
            <ProfileRow label="Classes" value={formatSectionNames(sections, selected.section_ids)} />
            <ProfileRow label="Spécialisation" value={selected.specialization} />
            <ProfileRow label="Téléphone" value={selected.phone} />
            <ProfileRow label="Email" value={selected.email} />
            <ProfileRow label="Embauche" value={selected.hired_at} />
          </ProfilePanel>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Supprimer l'enseignant"
        message="La fiche sera retirée du registre."
        onConfirm={() => {
          deleteTeacher(deleteId);
          if (selectedId === deleteId) setSelectedId(null);
          addToast('Enseignant supprimé.');
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
