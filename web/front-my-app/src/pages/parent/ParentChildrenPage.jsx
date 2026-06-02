import React, { useMemo, useState } from 'react';
import { useParent } from '../../context/ParentContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import ChildSelector from '../../components/parent/ChildSelector';
import ProfilePanel, { ProfileRow } from '../../components/secretary/ProfilePanel';

const STATUS_LABELS = {
  present: 'Présent',
  absent: 'Absent',
  late: 'Retard',
};

export default function ParentChildrenPage() {
  const { myChildren, selectedChild, getChildAttendance } = useParent();
  const [monthFilter, setMonthFilter] = useState('2026-05');

  const attendance = useMemo(() => {
    if (!selectedChild) return [];
    return getChildAttendance(selectedChild.student_id).filter((a) =>
      a.date.startsWith(monthFilter)
    );
  }, [selectedChild, getChildAttendance, monthFilter]);

  const stats = useMemo(() => {
    const present = attendance.filter((a) => a.status === 'present').length;
    const absent = attendance.filter((a) => a.status === 'absent').length;
    const late = attendance.filter((a) => a.status === 'late').length;
    return { present, absent, late };
  }, [attendance]);

  const listColumns = [
    {
      key: 'name',
      label: 'Enfant',
      render: (r) => `${r.first_name} ${r.last_name}`,
    },
    { key: 'grade', label: 'Niveau' },
    { key: 'section', label: 'Classe' },
    { key: 'matricule', label: 'Matricule' },
  ];

  const attColumns = [
    { key: 'date', label: 'Date' },
    {
      key: 'status',
      label: 'Statut',
      render: (r) => (
        <span className={`status-pill status-pill--${r.status}`}>
          {STATUS_LABELS[r.status] || r.status}
        </span>
      ),
    },
  ];

  return (
    <div className="page">
      <header className="page-header">
        <h1>Mes enfants</h1>
        <p className="page-header__sub">
          Liste de vos enfants inscrits, profils et suivi des présences / absences.
        </p>
      </header>

      <GlassCard className="form-card">
        <h2 className="card-title">Liste de mes enfants</h2>
        <DataTable columns={listColumns} rows={myChildren} emptyMessage="Aucun enfant lié au compte." />
      </GlassCard>

      <ChildSelector className="child-selector--spaced" />

      {selectedChild && (
        <div className="registry-layout">
          <div className="registry-layout__main">
            <ProfilePanel title={`Profil — ${selectedChild.first_name} ${selectedChild.last_name}`}>
              <ProfileRow label="Matricule" value={selectedChild.matricule} />
              <ProfileRow label="Niveau" value={selectedChild.grade} />
              <ProfileRow label="Classe" value={selectedChild.section} />
            </ProfilePanel>

            <GlassCard style={{ marginTop: '1.5rem' }}>
              <div className="page-header" style={{ marginBottom: '1rem' }}>
                <h2>Présences & absences</h2>
                <label className="field field--inline">
                  <span>Mois</span>
                  <input
                    type="month"
                    value={monthFilter}
                    onChange={(e) => setMonthFilter(e.target.value)}
                  />
                </label>
              </div>

              <div className="stat-tiles stat-tiles--inline">
                <div className="stat-tile glass-card">
                  <span className="stat-tile__label">Présences</span>
                  <strong className="stat-tile__value">{stats.present}</strong>
                </div>
                <div className="stat-tile glass-card">
                  <span className="stat-tile__label">Absences</span>
                  <strong className="stat-tile__value">{stats.absent}</strong>
                </div>
                <div className="stat-tile glass-card">
                  <span className="stat-tile__label">Retards</span>
                  <strong className="stat-tile__value">{stats.late}</strong>
                </div>
              </div>

              <DataTable
                columns={attColumns}
                rows={attendance}
                emptyMessage="Aucun relevé pour cette période."
              />
            </GlassCard>
          </div>
        </div>
      )}
    </div>
  );
}
