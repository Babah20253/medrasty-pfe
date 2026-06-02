import React, { useState } from 'react';
import { useSupervisor } from '../../context/SupervisorContext';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';

export default function SupervisorActivitiesPage() {
  const { supervisionShifts, activities, addSupervisionShift, addActivity, supervisedClasses } =
    useSupervisor();
  const { addToast } = useToast();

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
    addToast('Permanence ajoutée.');
    setShiftForm({ date: '', task: '', time: '', zone: '' });
  };

  const submitAct = (e) => {
    e.preventDefault();
    if (!actForm.title.trim() || !actForm.date) return;
    const classNames = actForm.classes.map((id) => supervisedClasses.find((c) => c.id === id)?.name).filter(Boolean);
    addActivity({ ...actForm, classes: classNames });
    addToast('Activité enregistrée.');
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

  const shiftCols = [
    { key: 'date', label: 'Date' },
    { key: 'task', label: 'Mission' },
    { key: 'time', label: 'Horaire' },
    { key: 'zone', label: 'Zone' },
  ];

  const actCols = [
    { key: 'title', label: 'Activité' },
    { key: 'date', label: 'Date' },
    { key: 'type', label: 'Type' },
    {
      key: 'status',
      label: 'Statut',
      render: (r) => (
        <span className={`status-pill status-pill--${r.status === 'confirmed' ? 'paid' : 'pending'}`}>
          {r.status === 'confirmed' ? 'Confirmée' : 'Planifiée'}
        </span>
      ),
    },
    {
      key: 'classes',
      label: 'Classes',
      render: (r) => (Array.isArray(r.classes) ? r.classes.join(', ') : r.classes),
    },
  ];

  return (
    <div className="page">
      <header className="page-header">
        <h1>Permanences & activités</h1>
        <p className="page-header__sub">
          Planning de surveillance et coordination des événements scolaires.
        </p>
      </header>

      <div className="tabs">
        <button type="button" className={`tabs__btn ${tab === 'shifts' ? 'tabs__btn--active' : ''}`} onClick={() => setTab('shifts')}>
          Mes permanences
        </button>
        <button type="button" className={`tabs__btn ${tab === 'events' ? 'tabs__btn--active' : ''}`} onClick={() => setTab('events')}>
          Activités / sorties
        </button>
      </div>

      {tab === 'shifts' && (
        <>
          <GlassCard className="form-card">
            <h2>Ajouter une permanence</h2>
            <form className="form-grid" onSubmit={submitShift}>
              <label className="field">
                <span>Date</span>
                <input type="date" value={shiftForm.date} onChange={(e) => setShiftForm({ ...shiftForm, date: e.target.value })} />
              </label>
              <label className="field">
                <span>Mission</span>
                <input value={shiftForm.task} onChange={(e) => setShiftForm({ ...shiftForm, task: e.target.value })} placeholder="File du matin..." />
              </label>
              <label className="field">
                <span>Horaire</span>
                <input value={shiftForm.time} onChange={(e) => setShiftForm({ ...shiftForm, time: e.target.value })} placeholder="07:30-08:00" />
              </label>
              <label className="field">
                <span>Zone</span>
                <input value={shiftForm.zone} onChange={(e) => setShiftForm({ ...shiftForm, zone: e.target.value })} />
              </label>
              <button type="submit" className="btn btn--primary">
                Ajouter
              </button>
            </form>
          </GlassCard>
          <DataTable columns={shiftCols} rows={supervisionShifts} emptyMessage="Aucune permanence." />
        </>
      )}

      {tab === 'events' && (
        <>
          <GlassCard className="form-card">
            <h2>Nouvelle activité</h2>
            <form onSubmit={submitAct}>
              <div className="form-grid">
                <label className="field">
                  <span>Titre</span>
                  <input value={actForm.title} onChange={(e) => setActForm({ ...actForm, title: e.target.value })} />
                </label>
                <label className="field">
                  <span>Date</span>
                  <input type="date" value={actForm.date} onChange={(e) => setActForm({ ...actForm, date: e.target.value })} />
                </label>
                <label className="field">
                  <span>Type</span>
                  <select value={actForm.type} onChange={(e) => setActForm({ ...actForm, type: e.target.value })}>
                    <option value="event">Événement</option>
                    <option value="trip">Sortie</option>
                    <option value="sport">Sport</option>
                  </select>
                </label>
              </div>
              <div className="field field--full">
                <span>Classes concernées</span>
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
                Enregistrer l&apos;activité
              </button>
            </form>
          </GlassCard>
          <DataTable columns={actCols} rows={activities} emptyMessage="Aucune activité." />
        </>
      )}
    </div>
  );
}
