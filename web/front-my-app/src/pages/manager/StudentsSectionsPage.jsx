import React, { useMemo, useState } from 'react';
import { useManager } from '../../context/ManagerContext';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import ConfirmDialog from '../../components/ConfirmDialog';
import { DeleteIconButton, EditIconButton, RowActions } from '../../components/actions/RowActionButtons';

export default function StudentsSectionsPage() {
  const {
    students,
    sections,
    levels,
    transferRequests,
    globalSearch,
    addStudent,
    updateStudent,
    deleteStudent,
    transferStudent,
    approveTransferRequest,
    rejectTransferRequest,
  } = useManager();
  const { addToast } = useToast();

  const [tab, setTab] = useState('students');
  const [form, setForm] = useState({
    matricule: '',
    first_name: '',
    last_name: '',
    section_id: '',
    parent_phone: '',
    birth_date: '',
    gender: 'M',
  });
  const [editId, setEditId] = useState(null);
  const [transferId, setTransferId] = useState(null);
  const [transferSection, setTransferSection] = useState('');
  const [deleteId, setDeleteId] = useState(null);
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

  const q = globalSearch.trim().toLowerCase();

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      if (!q) return true;
      const sec = sections.find((x) => x.id === s.section_id);
      const hay = `${s.matricule} ${s.first_name} ${s.last_name} ${sec?.name || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [students, sections, q]);

  const sectionName = (id) => sections.find((s) => s.id === id)?.name || '—';
  const levelName = (levelId) => levels.find((l) => l.id === levelId)?.name || '—';

  const resetForm = () => {
    setForm({
      matricule: '',
      first_name: '',
      last_name: '',
      section_id: sections[0]?.id || '',
      parent_phone: '',
      birth_date: '',
      gender: 'M',
    });
    setEditId(null);
  };

  const submitStudent = (e) => {
    e.preventDefault();
    if (!form.matricule.trim() || !form.first_name.trim() || !form.section_id) {
      addToast('Remplissez les champs obligatoires.', 'error');
      return;
    }
    if (editId) {
      updateStudent(editId, form);
      addToast('Données élève mises à jour.');
    } else {
      addStudent(form);
      addToast('Élève enregistré.');
    }
    resetForm();
  };

  const startEdit = (row) => {
    setEditId(row.id);
    setForm({
      matricule: row.matricule,
      first_name: row.first_name,
      last_name: row.last_name,
      section_id: row.section_id,
      parent_phone: row.parent_phone,
      birth_date: row.birth_date,
      gender: row.gender,
    });
    setTab('students');
  };

  const confirmTransfer = () => {
    if (!transferId || !transferSection) return;
    transferStudent(transferId, transferSection);
    addToast('Transfert de classe effectué.');
    setTransferId(null);
    setTransferSection('');
  };

  const studentColumns = [
    { key: 'matricule', label: 'Matricule' },
    {
      key: 'name',
      label: 'Élève',
      render: (r) => `${r.first_name} ${r.last_name}`,
    },
    { key: 'section', label: 'Classe', render: (r) => sectionName(r.section_id) },
    { key: 'parent_phone', label: 'Tél. parent' },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <RowActions className="table-actions">
          <EditIconButton onClick={() => startEdit(r)} />
          <button
            type="button"
            className="btn btn--sm btn--primary"
            onClick={() => {
              setTransferId(r.id);
              setTransferSection(String(r.section_id));
            }}
          >
            Transférer
          </button>
          <DeleteIconButton onClick={() => setDeleteId(r.id)} />
        </RowActions>
      ),
    },
  ];

  const sectionColumns = [
    { key: 'name', label: 'Classe' },
    { key: 'level', label: 'Niveau', render: (r) => levelName(r.level_id) },
    { key: 'capacity', label: 'Capacité' },
    {
      key: 'count',
      label: 'Effectif',
      render: (r) => students.filter((s) => s.section_id === r.id).length,
    },
  ];

  const pendingTransfers = transferRequests.filter((t) => t.status === 'pending');

  return (
    <div className="page">
      <header className="page-header">
        <h1>Élèves & classes</h1>
        <p className="page-header__sub">
          Consultation des listes, modification des données académiques et validation des transferts.
        </p>
      </header>

      <div className="tabs">
        <button
          type="button"
          className={`tabs__btn ${tab === 'students' ? 'tabs__btn--active' : ''}`}
          onClick={() => setTab('students')}
        >
          Élèves
        </button>
        <button
          type="button"
          className={`tabs__btn ${tab === 'sections' ? 'tabs__btn--active' : ''}`}
          onClick={() => setTab('sections')}
        >
          Rapport par classe
        </button>
        <button
          type="button"
          className={`tabs__btn ${tab === 'transfers' ? 'tabs__btn--active' : ''}`}
          onClick={() => setTab('transfers')}
        >
          Transferts ({pendingTransfers.length})
        </button>
      </div>

      {tab === 'students' && (
        <>
          <GlassCard className="form-card">
            <h2>{editId ? 'Modifier un élève' : 'Ajouter / mettre à jour'}</h2>
            <form className="form-grid" onSubmit={submitStudent}>
              <label className="field">
                <span>Matricule</span>
                <input
                  value={form.matricule}
                  onChange={(e) => setForm({ ...form, matricule: e.target.value })}
                />
              </label>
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
                <span>Classe</span>
                <select
                  value={form.section_id}
                  onChange={(e) => setForm({ ...form, section_id: e.target.value })}
                >
                  {sections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Téléphone parent</span>
                <input
                  value={form.parent_phone}
                  onChange={(e) => setForm({ ...form, parent_phone: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Date de naissance</span>
                <input
                  type="date"
                  value={form.birth_date}
                  onChange={(e) => setForm({ ...form, birth_date: e.target.value })}
                />
              </label>
              <div className="form-actions">
                <button type="submit" className="btn btn--primary">
                  {editId ? 'Enregistrer' : 'Ajouter'}
                </button>
                {editId && (
                  <button type="button" className="btn btn--ghost" onClick={resetForm}>
                    Annuler
                  </button>
                )}
              </div>
            </form>
          </GlassCard>

          <DataTable
            columns={studentColumns}
            rows={filteredStudents}
            emptyMessage="Aucun élève trouvé."
          />
        </>
      )}

      {tab === 'sections' && (
        <>
          <p className="page-header__sub" style={{ marginTop: 0, marginBottom: '1rem' }}>
            Cliquez sur une classe pour afficher la liste des élèves inscrits.
          </p>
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
        </>
      )}

      {tab === 'transfers' && (
        <GlassCard>
          {pendingTransfers.length === 0 ? (
            <p className="empty-msg">Aucune demande en attente.</p>
          ) : (
            <ul className="transfer-list">
              {pendingTransfers.map((t) => {
                const st = students.find((s) => s.id === t.student_id);
                return (
                  <li key={t.id} className="transfer-list__item">
                    <div>
                      <strong>
                        {st?.first_name} {st?.last_name}
                      </strong>
                      <p>
                        {sectionName(t.from_section_id)} → {sectionName(t.to_section_id)}
                      </p>
                      <em>{t.reason}</em>
                    </div>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="btn btn--primary btn--sm"
                        onClick={() => {
                          approveTransferRequest(t.id);
                          addToast('Transfert approuvé.');
                        }}
                      >
                        Approuver
                      </button>
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        onClick={() => {
                          rejectTransferRequest(t.id);
                          addToast('Transfert refusé.');
                        }}
                      >
                        Refuser
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </GlassCard>
      )}

      {transferId && (
        <div className="dialog-overlay" role="dialog">
          <div className="dialog glass-card">
            <h3>Classe de destination</h3>
            <select
              className="field-select-full"
              value={transferSection}
              onChange={(e) => setTransferSection(e.target.value)}
            >
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <div className="dialog-actions">
              <button type="button" className="btn btn--ghost" onClick={() => setTransferId(null)}>
                Annuler
              </button>
              <button type="button" className="btn btn--primary" onClick={confirmTransfer}>
                Confirmer le transfert
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Supprimer l'élève"
        message="Cette action est irréversible."
        onConfirm={() => {
          deleteStudent(deleteId);
          addToast('Élève supprimé.');
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
