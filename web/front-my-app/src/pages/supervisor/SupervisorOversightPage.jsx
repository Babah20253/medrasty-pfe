import React, { useMemo } from 'react';
import { useSupervisor } from '../../context/SupervisorContext';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import ClassSelector from '../../components/supervisor/ClassSelector';

export default function SupervisorOversightPage() {
  const { selectedClass, classSchedules, teacherAttendance, supervisedClasses, updateTeacherAttendance } =
    useSupervisor();
  const { addToast } = useToast();

  const schedules = useMemo(
    () => (selectedClass ? classSchedules.filter((s) => s.class_id === selectedClass.id) : classSchedules),
    [classSchedules, selectedClass]
  );

  const teachers = useMemo(() => {
    if (!selectedClass) return teacherAttendance;
    return teacherAttendance.filter((t) => t.class_id === selectedClass.id);
  }, [teacherAttendance, selectedClass]);

  const scheduleCols = [
    { key: 'day', label: 'Jour' },
    { key: 'period', label: 'Horaire' },
    { key: 'subject', label: 'Matière' },
    { key: 'teacher', label: 'Enseignant' },
    { key: 'room', label: 'Salle' },
  ];

  const teacherCols = [
    { key: 'teacher_name', label: 'Enseignant' },
    { key: 'date', label: 'Date' },
    {
      key: 'status',
      label: 'Présence',
      render: (r) => (
        <span className={`status-pill status-pill--${r.status === 'present' ? 'paid' : 'absent'}`}>
          {r.status === 'present' ? 'Présent' : 'Absent'}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="table-actions">
          <button
            type="button"
            className="btn btn--sm btn--ghost"
            onClick={() => {
              updateTeacherAttendance(r.id, 'present');
              addToast('Marqué présent.');
            }}
          >
            Présent
          </button>
          <button
            type="button"
            className="btn btn--sm btn--danger"
            onClick={() => {
              updateTeacherAttendance(r.id, 'absent');
              addToast('Marqué absent.');
            }}
          >
            Absent
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="page">
      <header className="page-header">
        <h1>Classes & enseignants</h1>
        <p className="page-header__sub">
          Emplois du temps et suivi de présence du corps enseignant.
        </p>
      </header>

      <ClassSelector className="child-selector--spaced" />

      <GlassCard>
        <h2 className="card-title">
          Emploi du temps — {selectedClass?.name || 'toutes les classes'}
        </h2>
        <DataTable columns={scheduleCols} rows={schedules} emptyMessage="Aucun cours planifié." />
      </GlassCard>

      <GlassCard style={{ marginTop: '1.5rem' }}>
        <h2 className="card-title">Présence des enseignants</h2>
        <DataTable columns={teacherCols} rows={teachers} emptyMessage="Aucun relevé." />
      </GlassCard>

      <p className="text-muted" style={{ marginTop: '1rem' }}>
        Classes supervisées : {supervisedClasses.map((c) => c.name).join(', ')}
      </p>
    </div>
  );
}
