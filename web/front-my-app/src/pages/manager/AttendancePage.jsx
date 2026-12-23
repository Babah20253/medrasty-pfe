import React, { useMemo, useState } from 'react';
import { useManager } from '../../context/ManagerContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';

export default function AttendancePage() {
  const { t } = useLanguage();
  const { attendance, students, staff, addAttendance } = useManager();
  const { addToast } = useToast();

  const STATUS_LABELS = useMemo(() => ({
    present: t('common.present'),
    absent:  t('common.absent'),
    late:    t('common.late'),
    excused: t('common.excused'),
  }), [t]);

  const [view, setView] = useState('students');
  const [monthFilter, setMonthFilter] = useState('2026-05');
  const [form, setForm] = useState({ date: '2026-05-21', person_type: 'student', person_id: '', status: 'present' });

  const filtered = useMemo(() => attendance.filter((a) => {
    if (view === 'students' && a.person_type !== 'student') return false;
    if (view === 'staff' && a.person_type !== 'staff') return false;
    return a.date.startsWith(monthFilter);
  }), [attendance, view, monthFilter]);

  const stats = useMemo(() => {
    const monthRecords = attendance.filter((a) => a.date.startsWith(monthFilter));
    return {
      present: monthRecords.filter((a) => a.status === 'present').length,
      absent:  monthRecords.filter((a) => a.status === 'absent').length,
      late:    monthRecords.filter((a) => a.status === 'late').length,
      total:   monthRecords.length,
    };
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
    if (!form.person_id) { addToast(t('manager.attendancePage.personRequired'), 'error'); return; }
    addAttendance(form);
    addToast(t('manager.attendancePage.recordAdded'));
    setForm({ ...form, person_id: '' });
  };

  const people = form.person_type === 'student' ? students : staff.filter((m) => m.is_active);

  const columns = useMemo(() => [
    { key: 'date', label: t('common.date') },
    { key: 'type', label: t('common.type'), render: (r) => (r.person_type === 'student' ? t('manager.attendancePage.typeStudent') : t('manager.attendancePage.typeStaff')) },
    { key: 'name', label: t('common.name'), render: personName },
    {
      key: 'status',
      label: t('common.status'),
      render: (r) => (
        <span className={`status-pill status-pill--${r.status}`}>
          {STATUS_LABELS[r.status] || r.status}
        </span>
      ),
    },
  ], [t, STATUS_LABELS]);

  return (
    <div className="page">
      <header className="page-header">
        <h1>{t('manager.attendancePage.title')}</h1>
        <p className="page-header__sub">{t('manager.attendancePage.subtitle')}</p>
      </header>

      <div className="stat-tiles stat-tiles--inline">
        <div className="stat-tile glass-card">
          <span className="stat-tile__label">{t('manager.attendancePage.presentMonth')}</span>
          <strong className="stat-tile__value">{stats.present}</strong>
        </div>
        <div className="stat-tile glass-card">
          <span className="stat-tile__label">{t('manager.attendancePage.absencesMonth')}</span>
          <strong className="stat-tile__value">{stats.absent}</strong>
        </div>
        <div className="stat-tile glass-card">
          <span className="stat-tile__label">{t('manager.attendancePage.lateMonth')}</span>
          <strong className="stat-tile__value">{stats.late}</strong>
        </div>
        <div className="stat-tile glass-card">
          <span className="stat-tile__label">{t('manager.attendancePage.totalRecords')}</span>
          <strong className="stat-tile__value">{stats.total}</strong>
        </div>
      </div>

      <GlassCard className="form-card">
        <h2>{t('manager.attendancePage.addRecord')}</h2>
        <form className="form-grid form-grid--compact" onSubmit={submit}>
          <label className="field">
            <span>{t('common.date')}</span>
            <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </label>
          <label className="field">
            <span>{t('manager.attendancePage.category')}</span>
            <select value={form.person_type} onChange={(e) => setForm({ ...form, person_type: e.target.value, person_id: '' })}>
              <option value="student">{t('manager.attendancePage.typeStudent')}</option>
              <option value="staff">{t('manager.attendancePage.typeStaff')}</option>
            </select>
          </label>
          <label className="field">
            <span>{t('manager.attendancePage.person')}</span>
            <select value={form.person_id} onChange={(e) => setForm({ ...form, person_id: e.target.value })}>
              <option value="">{t('common.chooseSelect')}</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {form.person_type === 'student' ? `${p.first_name} ${p.last_name}` : p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{t('common.status')}</span>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <button type="submit" className="btn btn--primary">{t('common.save')}</button>
        </form>
      </GlassCard>

      <div className="tabs">
        <button type="button" className={`tabs__btn ${view === 'students' ? 'tabs__btn--active' : ''}`} onClick={() => setView('students')}>
          {t('manager.attendancePage.tabStudents')}
        </button>
        <button type="button" className={`tabs__btn ${view === 'staff' ? 'tabs__btn--active' : ''}`} onClick={() => setView('staff')}>
          {t('manager.attendancePage.tabStaff')}
        </button>
        <label className="field field--inline">
          <span>{t('manager.attendancePage.monthLabel')}</span>
          <input type="month" value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)} />
        </label>
      </div>

      <DataTable columns={columns} rows={filtered} emptyMessage={t('manager.attendancePage.noRecords')} />
    </div>
  );
}
