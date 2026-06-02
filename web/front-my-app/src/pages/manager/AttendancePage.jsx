import React, { useMemo, useState } from 'react';
import { useManager } from '../../context/ManagerContext';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';

const STATUS_LABELS = {
  present: 'Présent',
  absent: 'Absent',
  late: 'Retard',
  excused: 'Excusé',
};

export default function AttendancePage() {
  const { attendance, students, staff, addAttendance } = useManager();
  const { addToast } = useToast();

  const [view, setView] = useState('students');
  const [monthFilter, setMonthFilter] = useState('2026-05');
  const [form, setForm] = useState({
    date: '2026-05-21',
    person_type: 'student',
    person_id: '',
    status: 'present',
  });

  const filtered = useMemo(() => {
    return attendance.filter((a) => {
      if (view === 'students' && a.person_type !== 'student') return false;
      if (view === 'staff' && a.person_type !== 'staff') return false;
      return a.date.startsWith(monthFilter);
    });
  }, [attendance, view, monthFilter]);

  const stats = useMemo(() => {
    const monthRecords = attendance.filter((a) => a.date.startsWith(monthFilter));
    const present = monthRecords.filter((a) => a.status === 'present').length;
    const absent = monthRecords.filter((a) => a.status === 'absent').length;
    const late = monthRecords.filter((a) => a.status === 'late').length;
    return { present, absent, late, total: monthRecords.length };
  }, [attendance, monthFilter]);

  const personName = (a) => {
    if (a.person_type === 'student') {
      const s = students.find((x) => x.id === a.person_id);
      return s ? `${s.first_name} ${s.last_name}` : `#${a.person_id}`;
    }
    const m = staff.find((x) => x.id === a.person_id);
    return m?.name || `#${a.person_id}`;
  };

  const submit = (e) => {
    e.preventDefault();
    if (!form.person_id) {
      addToast('Sélectionnez une personne.', 'error');
      return;
    }
    addAttendance(form);
    addToast('Enregistrement de présence ajouté.');
    setForm({ ...form, person_id: '' });
  };

  const people =
    form.person_type === 'student'
      ? students
      : staff.filter((m) => m.is_active);

  const columns = [
    { key: 'date', label: 'Date' },
    {
      key: 'type',
      label: 'Type',
      render: (r) => (r.person_type === 'student' ? 'Élève' : 'Personnel'),
    },
    { key: 'name', label: 'Nom', render: personName },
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
        <h1>Présences & absences</h1>
        <p className="page-header__sub">
          Suivi quotidien et mensuel de la discipline — élèves et personnel.
        </p>
      </header>

      <div className="stat-tiles stat-tiles--inline">
        <div className="stat-tile glass-card">
          <span className="stat-tile__label">Présences (mois)</span>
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
        <div className="stat-tile glass-card">
          <span className="stat-tile__label">Total relevés</span>
          <strong className="stat-tile__value">{stats.total}</strong>
        </div>
      </div>

      <GlassCard className="form-card">
        <h2>Ajouter un relevé (démo)</h2>
        <form className="form-grid form-grid--compact" onSubmit={submit}>
          <label className="field">
            <span>Date</span>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
          </label>
          <label className="field">
            <span>Catégorie</span>
            <select
              value={form.person_type}
              onChange={(e) =>
                setForm({ ...form, person_type: e.target.value, person_id: '' })
              }
            >
              <option value="student">Élève</option>
              <option value="staff">Personnel</option>
            </select>
          </label>
          <label className="field">
            <span>Personne</span>
            <select
              value={form.person_id}
              onChange={(e) => setForm({ ...form, person_id: e.target.value })}
            >
              <option value="">— Choisir —</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {form.person_type === 'student'
                    ? `${p.first_name} ${p.last_name}`
                    : p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Statut</span>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              {Object.entries(STATUS_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="btn btn--primary">
            Enregistrer
          </button>
        </form>
      </GlassCard>

      <div className="tabs">
        <button
          type="button"
          className={`tabs__btn ${view === 'students' ? 'tabs__btn--active' : ''}`}
          onClick={() => setView('students')}
        >
          Élèves
        </button>
        <button
          type="button"
          className={`tabs__btn ${view === 'staff' ? 'tabs__btn--active' : ''}`}
          onClick={() => setView('staff')}
        >
          Personnel
        </button>
        <label className="field field--inline">
          <span>Mois</span>
          <input
            type="month"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
          />
        </label>
      </div>

      <DataTable columns={columns} rows={filtered} emptyMessage="Aucun relevé pour cette période." />
    </div>
  );
}
