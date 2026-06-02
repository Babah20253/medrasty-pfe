import React from 'react';
import { useTeacher } from '../../context/TeacherContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';

const DAY_ORDER = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

export default function TeacherSchedulePage() {
  const { schedule, profile } = useTeacher();

  const sorted = [...schedule].sort(
    (a, b) => DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day) || a.period.localeCompare(b.period)
  );

  const columns = [
    { key: 'day', label: 'Jour' },
    { key: 'period', label: 'Horaire' },
    { key: 'class_name', label: 'Classe' },
    { key: 'subject', label: 'Matière' },
    { key: 'room', label: 'Salle' },
  ];

  return (
    <div className="page">
      <header className="page-header">
        <h1>Emploi du temps</h1>
        <p className="page-header__sub">
          Planning hebdomadaire — {profile.name}.
        </p>
      </header>

      <GlassCard>
        <DataTable columns={columns} rows={sorted} emptyMessage="Aucun cours planifié." />
      </GlassCard>
    </div>
  );
}
