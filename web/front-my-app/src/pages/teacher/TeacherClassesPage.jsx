import React, { useMemo } from 'react';
import { useTeacher } from '../../context/TeacherContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import ClassSelector from '../../components/teacher/ClassSelector';

export default function TeacherClassesPage() {
  const { classes, selectedClass, profile, getClassStudents } = useTeacher();

  const students = useMemo(
    () => (selectedClass ? getClassStudents(selectedClass.id) : []),
    [selectedClass, getClassStudents]
  );

  const classColumns = [
    { key: 'name', label: 'Classe' },
    { key: 'subject', label: 'Matière' },
    { key: 'level', label: 'Niveau' },
    { key: 'student_count', label: 'Effectif' },
  ];

  const studentColumns = [
    { key: 'matricule', label: 'Matricule' },
    {
      key: 'name',
      label: 'Élève',
      render: (r) => `${r.first_name} ${r.last_name}`,
    },
    { key: 'birth_date', label: 'Naissance' },
    {
      key: 'average',
      label: 'Moyenne',
      render: (r) => (r.average != null ? `${r.average}/20` : '—'),
    },
  ];

  return (
    <div className="page">
      <header className="page-header">
        <h1>Classes & matières</h1>
        <p className="page-header__sub">
          Classes et matières qui vous sont assignées — {profile.subject}.
        </p>
      </header>

      <GlassCard className="form-card">
        <h2 className="card-title">Mes classes assignées</h2>
        <DataTable columns={classColumns} rows={classes} emptyMessage="Aucune classe assignée." />
      </GlassCard>

      <ClassSelector className="child-selector--spaced" />

      {selectedClass && (
        <GlassCard>
          <h2 className="card-title">
            Élèves — {selectedClass.name} ({selectedClass.subject})
          </h2>
          <DataTable columns={studentColumns} rows={students} emptyMessage="Aucun élève dans cette classe." />
        </GlassCard>
      )}
    </div>
  );
}
