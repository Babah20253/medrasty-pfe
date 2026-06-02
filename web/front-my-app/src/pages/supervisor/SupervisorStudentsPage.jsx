import React, { useMemo, useState } from 'react';
import { useSupervisor } from '../../context/SupervisorContext';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import ClassSelector from '../../components/supervisor/ClassSelector';

const ATT_STATUS = { present: 'Présent', absent: 'Absent', late: 'Retard' };
const NOTE_TYPES = {
  lateness: 'Retard',
  incident: 'Incident',
  excellence: 'Excellence',
  other: 'Autre',
};

export default function SupervisorStudentsPage() {
  const {
    selectedClass,
    supervisedClasses,
    students,
    studentAttendance,
    disciplineNotes,
    getClassStudents,
    recordStudentAttendance,
    addDisciplineNote,
  } = useSupervisor();
  const { addToast } = useToast();

  const [tab, setTab] = useState('list');
  const [attForm, setAttForm] = useState({
    student_id: '',
    date: new Date().toISOString().slice(0, 10),
    status: 'present',
  });
  const [noteForm, setNoteForm] = useState({
    student_id: '',
    type: 'lateness',
    note: '',
    severity: 'medium',
    date: new Date().toISOString().slice(0, 10),
  });

  const classStudents = useMemo(
    () => (selectedClass ? getClassStudents(selectedClass.id) : students),
    [selectedClass, getClassStudents, students]
  );

  const className = (id) => supervisedClasses.find((c) => c.id === id)?.name || '—';
  const studentName = (id) => {
    const s = students.find((x) => x.id === id);
    return s ? `${s.first_name} ${s.last_name}` : '—';
  };

  const classAttendance = useMemo(() => {
    const ids = classStudents.map((s) => s.id);
    return studentAttendance.filter((a) => ids.includes(a.student_id));
  }, [classStudents, studentAttendance]);

  const classNotes = useMemo(() => {
    const ids = classStudents.map((s) => s.id);
    return disciplineNotes.filter((n) => ids.includes(n.student_id));
  }, [classStudents, disciplineNotes]);

  const submitAtt = (e) => {
    e.preventDefault();
    if (!attForm.student_id) return;
    recordStudentAttendance(attForm);
    addToast('Présence enregistrée.');
    setAttForm({ ...attForm, student_id: '' });
  };

  const submitNote = (e) => {
    e.preventDefault();
    if (!noteForm.student_id || !noteForm.note.trim()) return;
    addDisciplineNote(noteForm);
    addToast('Note disciplinaire enregistrée (visible direction & parents).');
    setNoteForm({ ...noteForm, note: '', student_id: '' });
  };

  const listCols = [
    { key: 'matricule', label: 'Matricule' },
    {
      key: 'name',
      label: 'Élève',
      render: (r) => `${r.first_name} ${r.last_name}`,
    },
    { key: 'class', label: 'Classe', render: (r) => className(r.class_id) },
    {
      key: 'behaviour',
      label: 'Comportement',
      render: (r) => (
        <span className={`status-pill status-pill--${r.behaviour_status === 'good' ? 'paid' : 'late'}`}>
          {r.behaviour_status === 'good' ? 'Bon' : 'À surveiller'}
        </span>
      ),
    },
  ];

  const attCols = [
    { key: 'date', label: 'Date' },
    { key: 'student', label: 'Élève', render: (r) => studentName(r.student_id) },
    {
      key: 'status',
      label: 'Statut',
      render: (r) => (
        <span className={`status-pill status-pill--${r.status}`}>{ATT_STATUS[r.status]}</span>
      ),
    },
  ];

  const noteCols = [
    { key: 'date', label: 'Date' },
    { key: 'student', label: 'Élève', render: (r) => studentName(r.student_id) },
    { key: 'type', label: 'Type', render: (r) => NOTE_TYPES[r.type] || r.type },
    { key: 'note', label: 'Observation' },
  ];

  return (
    <div className="page">
      <header className="page-header">
        <h1>Élèves & discipline</h1>
        <p className="page-header__sub">
          Listes d&apos;élèves, présences / absences et notes de comportement.
        </p>
      </header>

      <ClassSelector className="child-selector--spaced" />

      <div className="tabs">
        <button type="button" className={`tabs__btn ${tab === 'list' ? 'tabs__btn--active' : ''}`} onClick={() => setTab('list')}>
          Liste élèves
        </button>
        <button type="button" className={`tabs__btn ${tab === 'attendance' ? 'tabs__btn--active' : ''}`} onClick={() => setTab('attendance')}>
          Présences
        </button>
        <button type="button" className={`tabs__btn ${tab === 'discipline' ? 'tabs__btn--active' : ''}`} onClick={() => setTab('discipline')}>
          Notes discipline
        </button>
      </div>

      {tab === 'list' && <DataTable columns={listCols} rows={classStudents} emptyMessage="Aucun élève." />}

      {tab === 'attendance' && (
        <>
          <GlassCard className="form-card">
            <h2>Enregistrer / modifier une présence</h2>
            <form className="form-grid" onSubmit={submitAtt}>
              <label className="field">
                <span>Élève</span>
                <select
                  value={attForm.student_id}
                  onChange={(e) => setAttForm({ ...attForm, student_id: e.target.value })}
                >
                  <option value="">— Choisir —</option>
                  {classStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.first_name} {s.last_name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Date</span>
                <input
                  type="date"
                  value={attForm.date}
                  onChange={(e) => setAttForm({ ...attForm, date: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Statut</span>
                <select
                  value={attForm.status}
                  onChange={(e) => setAttForm({ ...attForm, status: e.target.value })}
                >
                  {Object.entries(ATT_STATUS).map(([k, v]) => (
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
          <DataTable columns={attCols} rows={classAttendance} emptyMessage="Aucun relevé." />
        </>
      )}

      {tab === 'discipline' && (
        <>
          <GlassCard className="form-card">
            <h2>Note disciplinaire / comportement</h2>
            <form className="form-grid" onSubmit={submitNote}>
              <label className="field">
                <span>Élève</span>
                <select
                  value={noteForm.student_id}
                  onChange={(e) => setNoteForm({ ...noteForm, student_id: e.target.value })}
                >
                  <option value="">— Choisir —</option>
                  {classStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.first_name} {s.last_name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Type</span>
                <select
                  value={noteForm.type}
                  onChange={(e) => setNoteForm({ ...noteForm, type: e.target.value })}
                >
                  {Object.entries(NOTE_TYPES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field field--full">
                <span>Observation</span>
                <textarea
                  rows={3}
                  value={noteForm.note}
                  onChange={(e) => setNoteForm({ ...noteForm, note: e.target.value })}
                />
              </label>
              <button type="submit" className="btn btn--primary">
                Enregistrer la note
              </button>
            </form>
          </GlassCard>
          <DataTable columns={noteCols} rows={classNotes} emptyMessage="Aucune note." />
        </>
      )}
    </div>
  );
}
