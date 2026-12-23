import React, { useMemo, useState } from 'react';
import { useSupervisor } from '../../context/SupervisorContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';

export default function SupervisorActivitiesPage() {
  const { supervisionShifts, activities, addSupervisionShift, addActivity, supervisedClasses } =
    useSupervisor();
  const { addToast } = useToast();
  const { t } = useLanguage();

  const [tab, setTab] = useState('shifts');
  const [shiftForm, setShiftForm] = useState({
    date: '',
    task: '',
    time: '',
    zone: '',
  });
  const [actForm, setActForm] = useState({
    title: '',
    date: '',
    type: 'event',
    status: 'planned',
    classes: [],
  });

  const submitShift = (e) => {
    e.preventDefault();
    if (!shiftForm.task.trim() || !shiftForm.date) return;
    addSupervisionShift(shiftForm);
    addToast(t('supervisor.activitiesPage.toastShiftAdded'));
    setShiftForm({ date: '', task: '', time: '', zone: '' });
  };

  const submitAct = (e) => {
    e.preventDefault();
    if (!actForm.title.trim() || !actForm.date) return;
    const classNames = actForm.classes.map((id) => supervisedClasses.find((c) => c.id === id)?.name).filter(Boolean);
    addActivity({ ...actForm, classes: classNames });
    addToast(t('supervisor.activitiesPage.toastActivityAdded'));
    setActForm({ title: '', date: '', type: 'event', status: 'planned', classes: [] });
  };

  const toggleClass = (id) => {
    setActForm((f) => {
      const ids = new Set(f.classes);
      if (ids.has(id)) ids.delete(id);
      else ids.add(id);
      return { ...f, classes: [...ids] };
    });
  };

  const shiftCols = useMemo(() => [
    { key: 'date', label: t('supervisor.activitiesPage.colDate') },
    { key: 'task', label: t('supervisor.activitiesPage.colMission') },
    { key: 'time', label: t('supervisor.activitiesPage.colSchedule') },
    { key: 'zone', label: t('supervisor.activitiesPage.colZone') },
  ], [t]);

  const actCols = useMemo(() => [
    { key: 'title', label: t('supervisor.activitiesPage.colActivity') },
    { key: 'date', label: t('supervisor.activitiesPage.colDate') },
    { key: 'type', label: t('supervisor.activitiesPage.colType') },
    {
      key: 'status',
      label: t('supervisor.activitiesPage.colStatus'),
      render: (r) => (
        <span className={`status-pill status-pill--${r.status === 'confirmed' ? 'paid' : 'pending'}`}>
          {r.status === 'confirmed' ? t('supervisor.activitiesPage.statusConfirmed') : t('supervisor.activitiesPage.statusPlanned')}
        </span>
      ),
    },
    {
      key: 'classes',
      label: t('supervisor.activitiesPage.colClasses'),
      render: (r) => (Array.isArray(r.classes) ? r.classes.join(', ') : r.classes),
    },
  ], [t]);

  return (
    <div className="page">
      <header className="page-header">
        <h1>{t('supervisor.activitiesPage.title')}</h1>
        <p className="page-header__sub">
          {t('supervisor.activitiesPage.subtitle')}
        </p>
      </header>

      <div className="tabs">
        <button type="button" className={`tabs__btn ${tab === 'shifts' ? 'tabs__btn--active' : ''}`} onClick={() => setTab('shifts')}>
          {t('supervisor.activitiesPage.tabShifts')}
        </button>
        <button type="button" className={`tabs__btn ${tab === 'events' ? 'tabs__btn--active' : ''}`} onClick={() => setTab('events')}>
          {t('supervisor.activitiesPage.tabEvents')}
        </button>
      </div>

      {tab === 'shifts' && (
        <>
          <GlassCard className="form-card">
            <h2>{t('supervisor.activitiesPage.addShiftTitle')}</h2>
            <form className="form-grid" onSubmit={submitShift}>
              <label className="field">
                <span>{t('supervisor.activitiesPage.labelDate')}</span>
                <input type="date" value={shiftForm.date} onChange={(e) => setShiftForm({ ...shiftForm, date: e.target.value })} />
              </label>
              <label className="field">
                <span>{t('supervisor.activitiesPage.labelMission')}</span>
                <input value={shiftForm.task} onChange={(e) => setShiftForm({ ...shiftForm, task: e.target.value })} placeholder={t('supervisor.activitiesPage.placeholderMission')} />
              </label>
              <label className="field">
                <span>{t('supervisor.activitiesPage.labelSchedule')}</span>
                <input value={shiftForm.time} onChange={(e) => setShiftForm({ ...shiftForm, time: e.target.value })} placeholder={t('supervisor.activitiesPage.placeholderSchedule')} />
              </label>
              <label className="field">
                <span>{t('supervisor.activitiesPage.labelZone')}</span>
                <input value={shiftForm.zone} onChange={(e) => setShiftForm({ ...shiftForm, zone: e.target.value })} />
              </label>
              <button type="submit" className="btn btn--primary">
                {t('supervisor.activitiesPage.btnAdd')}
              </button>
            </form>
          </GlassCard>
          <DataTable columns={shiftCols} rows={supervisionShifts} emptyMessage={t('supervisor.activitiesPage.emptyShifts')} />
        </>
      )}

      {tab === 'events' && (
        <>
          <GlassCard className="form-card">
            <h2>{t('supervisor.activitiesPage.newActivityTitle')}</h2>
            <form onSubmit={submitAct}>
              <div className="form-grid">
                <label className="field">
                  <span>{t('supervisor.activitiesPage.labelTitle')}</span>
                  <input value={actForm.title} onChange={(e) => setActForm({ ...actForm, title: e.target.value })} />
                </label>
                <label className="field">
                  <span>{t('supervisor.activitiesPage.labelDate')}</span>
                  <input type="date" value={actForm.date} onChange={(e) => setActForm({ ...actForm, date: e.target.value })} />
                </label>
                <label className="field">
                  <span>{t('supervisor.activitiesPage.labelType')}</span>
                  <select value={actForm.type} onChange={(e) => setActForm({ ...actForm, type: e.target.value })}>
                    <option value="event">{t('supervisor.activitiesPage.typeEvent')}</option>
                    <option value="trip">{t('supervisor.activitiesPage.typeTrip')}</option>
                    <option value="sport">{t('supervisor.activitiesPage.typeSport')}</option>
                  </select>
                </label>
              </div>
              <div className="field field--full">
                <span>{t('supervisor.activitiesPage.labelClasses')}</span>
                <div className="parent-chips">
                  {supervisedClasses.map((c) => (
                    <label key={c.id} className="chip chip--selectable">
                      <input
                        type="checkbox"
                        checked={actForm.classes.includes(c.id)}
                        onChange={() => toggleClass(c.id)}
                      />
                      {c.name}
                    </label>
                  ))}
                </div>
              </div>
              <button type="submit" className="btn btn--primary" style={{ marginTop: '1rem' }}>
                {t('supervisor.activitiesPage.btnSaveActivity')}
              </button>
            </form>
          </GlassCard>
          <DataTable columns={actCols} rows={activities} emptyMessage={t('supervisor.activitiesPage.emptyActivities')} />
        </>
      )}
    </div>
  );
}
