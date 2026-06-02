import React, { useMemo, useState } from 'react';
import { useManager } from '../../context/ManagerContext';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import ConfirmDialog from '../../components/ConfirmDialog';
import { DeleteIconButton, EditIconButton, RowActions } from '../../components/actions/RowActionButtons';

export default function ClassesPage() {
  const {
    levels,
    sections,
    students,
    addLevel,
    updateLevel,
    deleteLevel,
    addSection,
    updateSection,
    deleteSection,
  } = useManager();
  const { addToast } = useToast();

  const [levelForm, setLevelForm] = useState({ name: '', order: levels.length + 1 });
  const [sectionForm, setSectionForm] = useState({
    name: '',
    level_id: levels[0]?.id || '',
    capacity: 35,
  });
  const [editLevelId, setEditLevelId] = useState(null);
  const [editSectionId, setEditSectionId] = useState(null);
  const [deleteLevelId, setDeleteLevelId] = useState(null);
  const [deleteSectionId, setDeleteSectionId] = useState(null);
  const [selectedSectionId, setSelectedSectionId] = useState(null);

  const selectedSection = sections.find((s) => s.id === selectedSectionId);
  const sectionStudents = useMemo(
    () => students.filter((s) => s.section_id === selectedSectionId),
    [students, selectedSectionId]
  );

  const sectionStudentColumns = [
    { key: 'matricule', label: 'Matricule' },
    {
      key: 'name',
      label: 'Élève',
      render: (r) => `${r.first_name} ${r.last_name}`,
    },
    { key: 'gender', label: 'Genre' },
    { key: 'parent_phone', label: 'Tél. parent' },
  ];

  const submitLevel = (e) => {
    e.preventDefault();
    if (!levelForm.name.trim()) return;
    if (editLevelId) {
      updateLevel(editLevelId, levelForm);
      addToast('Niveau mis à jour.');
      setEditLevelId(null);
    } else {
      addLevel(levelForm);
      addToast('Niveau ajouté.');
    }
    setLevelForm({ name: '', order: levels.length + 2 });
  };

  const submitSection = (e) => {
    e.preventDefault();
    if (!sectionForm.name.trim() || !sectionForm.level_id) return;
    if (editSectionId) {
      updateSection(editSectionId, sectionForm);
      addToast('Classe mise à jour.');
      setEditSectionId(null);
    } else {
      addSection(sectionForm);
      addToast('Classe créée.');
    }
    setSectionForm({ name: '', level_id: levels[0]?.id || '', capacity: 35 });
  };

  const levelColumns = [
    { key: 'name', label: 'Niveau / étape' },
    { key: 'order', label: 'Ordre' },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <RowActions className="table-actions">
          <EditIconButton
            onClick={() => {
              setEditLevelId(r.id);
              setLevelForm({ name: r.name, order: r.order });
            }}
          />
          <DeleteIconButton onClick={() => setDeleteLevelId(r.id)} />
        </RowActions>
      ),
    },
  ];

  const sectionColumns = [
    { key: 'name', label: 'Classe' },
    {
      key: 'level',
      label: 'Niveau',
      render: (r) => levels.find((l) => l.id === r.level_id)?.name || '—',
    },
    { key: 'capacity', label: 'Capacité max' },
    {
      key: 'enrolled',
      label: 'Inscrits',
      render: (r) => students.filter((s) => s.section_id === r.id).length,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <RowActions className="table-actions">
          <EditIconButton
            onClick={() => {
              setEditSectionId(r.id);
              setSectionForm({ name: r.name, level_id: r.level_id, capacity: r.capacity });
            }}
          />
          <DeleteIconButton onClick={() => setDeleteSectionId(r.id)} />
        </RowActions>
      ),
    },
  ];

  return (
    <div className="page">
      <header className="page-header">
        <h1>Niveaux & classes</h1>
        <p className="page-header__sub">
          Structuration académique de l&apos;établissement : étapes d&apos;études et classes selon le plan annuel.
        </p>
      </header>

      <div className="two-col-layout">
        <GlassCard className="form-card">
          <h2>Niveaux scolaires</h2>
          <form className="form-grid form-grid--compact" onSubmit={submitLevel}>
            <label className="field">
              <span>Libellé</span>
              <input
                value={levelForm.name}
                onChange={(e) => setLevelForm({ ...levelForm, name: e.target.value })}
                placeholder="Lycée — 1ère année"
              />
            </label>
            <label className="field">
              <span>Ordre</span>
              <input
                type="number"
                value={levelForm.order}
                onChange={(e) => setLevelForm({ ...levelForm, order: e.target.value })}
              />
            </label>
            <button type="submit" className="btn btn--primary">
              {editLevelId ? 'Mettre à jour' : 'Ajouter le niveau'}
            </button>
          </form>
          <DataTable columns={levelColumns} rows={levels} emptyMessage="Aucun niveau." />
        </GlassCard>

        <GlassCard className="form-card">
          <h2>Classes</h2>
          <form className="form-grid form-grid--compact" onSubmit={submitSection}>
            <label className="field">
              <span>Nom de la classe</span>
              <input
                value={sectionForm.name}
                onChange={(e) => setSectionForm({ ...sectionForm, name: e.target.value })}
                placeholder="1ère L"
              />
            </label>
            <label className="field">
              <span>Niveau</span>
              <select
                value={sectionForm.level_id}
                onChange={(e) => setSectionForm({ ...sectionForm, level_id: e.target.value })}
              >
                {levels.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Capacité</span>
              <input
                type="number"
                value={sectionForm.capacity}
                onChange={(e) => setSectionForm({ ...sectionForm, capacity: e.target.value })}
              />
            </label>
            <button type="submit" className="btn btn--primary">
              {editSectionId ? 'Mettre à jour' : 'Créer la classe'}
            </button>
          </form>
          <DataTable
            columns={sectionColumns}
            rows={sections}
            emptyMessage="Aucune classe."
            onRowClick={(row) => setSelectedSectionId(row.id)}
            getRowClassName={(row) => (row.id === selectedSectionId ? 'data-table__row--selected' : '')}
          />
          {selectedSection && (
            <GlassCard className="form-card" style={{ marginTop: '1rem' }}>
              <div className="dash-panel__head dash-panel__head--actions">
                <h3>
                  Élèves — {selectedSection.name}
                  <span className="text-muted" style={{ fontWeight: 400, marginLeft: '0.5rem' }}>
                    ({sectionStudents.length} inscrit{sectionStudents.length !== 1 ? 's' : ''})
                  </span>
                </h3>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => setSelectedSectionId(null)}
                >
                  Fermer
                </button>
              </div>
              <DataTable
                columns={sectionStudentColumns}
                rows={sectionStudents}
                emptyMessage="Aucun élève dans cette classe."
              />
            </GlassCard>
          )}
        </GlassCard>
      </div>

      <ConfirmDialog
        open={Boolean(deleteLevelId)}
        title="Supprimer le niveau"
        message="Les classes liées seront aussi supprimées."
        onConfirm={() => {
          deleteLevel(deleteLevelId);
          addToast('Niveau supprimé.');
          setDeleteLevelId(null);
        }}
        onCancel={() => setDeleteLevelId(null)}
      />
      <ConfirmDialog
        open={Boolean(deleteSectionId)}
        title="Supprimer la classe"
        message="Les élèves de cette classe ne seront plus assignés."
        onConfirm={() => {
          deleteSection(deleteSectionId);
          addToast('Classe supprimée.');
          setDeleteSectionId(null);
        }}
        onCancel={() => setDeleteSectionId(null)}
      />
    </div>
  );
}
