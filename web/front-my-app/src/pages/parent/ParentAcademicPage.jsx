import React, { useMemo, useState } from 'react';
import { useParent } from '../../context/ParentContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import ChildSelector from '../../components/parent/ChildSelector';

const HW_STATUS = {
  pending: 'À rendre',
  submitted: 'Rendu',
  late: 'En retard',
};

export default function ParentAcademicPage() {
  const { selectedChild, getChildGrades, getChildSchedule, getChildHomework } = useParent();
  const [tab, setTab] = useState('grades');

  const grades = useMemo(
    () => (selectedChild ? getChildGrades(selectedChild.student_id) : []),
    [selectedChild, getChildGrades]
  );

  const schedule = useMemo(
    () => (selectedChild ? getChildSchedule(selectedChild.student_id) : []),
    [selectedChild, getChildSchedule]
  );

  const homework = useMemo(
    () => (selectedChild ? getChildHomework(selectedChild.student_id) : []),
    [selectedChild, getChildHomework]
  );

  const gradeColumns = [
    { key: 'subject', label: 'Matière' },
    { key: 'term', label: 'Période' },
    {
      key: 'score',
      label: 'Note',
      render: (r) => (
        <strong>
          {r.score}/{r.max_score}
        </strong>
      ),
    },
    { key: 'published_at', label: 'Publié le' },
    { key: 'comment', label: 'Appréciation' },
  ];

  const scheduleColumns = [
    { key: 'day', label: 'Jour' },
    { key: 'period', label: 'Horaire' },
    { key: 'subject', label: 'Matière' },
    { key: 'room', label: 'Salle' },
    { key: 'teacher', label: 'Enseignant' },
  ];

  const hwColumns = [
    { key: 'subject', label: 'Matière' },
    { key: 'title', label: 'Devoir' },
    { key: 'due_date', label: 'À rendre le' },
    {
      key: 'status',
      label: 'Statut',
      render: (r) => (
        <span className={`status-pill status-pill--${r.status === 'submitted' ? 'paid' : r.status === 'late' ? 'overdue' : 'pending'}`}>
          {HW_STATUS[r.status]}
        </span>
      ),
    },
    { key: 'description', label: 'Détails' },
  ];

  return (
    <div className="page">
      <header className="page-header">
        <h1>Suivi académique</h1>
        <p className="page-header__sub">
          Notes, bulletins, emploi du temps et devoirs pour chaque enfant.
        </p>
      </header>

      <ChildSelector className="child-selector--spaced" />

      {!selectedChild ? (
        <p className="empty-msg">Sélectionnez un enfant.</p>
      ) : (
        <>
          <div className="tabs">
            <button
              type="button"
              className={`tabs__btn ${tab === 'grades' ? 'tabs__btn--active' : ''}`}
              onClick={() => setTab('grades')}
            >
              Notes & bulletins
            </button>
            <button
              type="button"
              className={`tabs__btn ${tab === 'schedule' ? 'tabs__btn--active' : ''}`}
              onClick={() => setTab('schedule')}
            >
              Emploi du temps
            </button>
            <button
              type="button"
              className={`tabs__btn ${tab === 'homework' ? 'tabs__btn--active' : ''}`}
              onClick={() => setTab('homework')}
            >
              Devoirs
            </button>
          </div>

          {tab === 'grades' && (
            <GlassCard>
              <h2 className="card-title">
                Résultats — {selectedChild.first_name} {selectedChild.last_name}
              </h2>
              <DataTable columns={gradeColumns} rows={grades} emptyMessage="Aucune note publiée." />
            </GlassCard>
          )}

          {tab === 'schedule' && (
            <GlassCard>
              <h2 className="card-title">Emploi du temps hebdomadaire</h2>
              <DataTable columns={scheduleColumns} rows={schedule} emptyMessage="Emploi du temps non disponible." />
            </GlassCard>
          )}

          {tab === 'homework' && (
            <GlassCard>
              <h2 className="card-title">Devoirs & travaux</h2>
              <DataTable columns={hwColumns} rows={homework} emptyMessage="Aucun devoir enregistré." />
            </GlassCard>
          )}
        </>
      )}
    </div>
  );
}
