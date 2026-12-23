import React, { useMemo, useState } from 'react';
import { useSupervisor } from '../../context/SupervisorContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import ClassSelector from '../../components/supervisor/ClassSelector';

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
  const { t } = useLanguage();

  const [tab, setTab] = useState('list');
  const [attForm, setAttForm] = useState({
    student_id: '',
    date: new Date().toISOString().slice(0, 10),
    status: 'absent',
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

  const [savingAtt, setSavingAtt] = React.useState(false);
  const [savingNote, setSavingNote] = React.useState(false);

  const submitAtt = async (e) => {
    e.preventDefault();
    if (!attForm.student_id) { addToast(t('supervisor.studentsPage.errorSelectStudent'), 'error'); return; }
    setSavingAtt(true);
    try {
      await recordStudentAttendance(attForm);
      addToast(t('supervisor.studentsPage.toastAbsenceSaved'));
      setAttForm({ ...attForm, student_id: '' });
    } catch (err) {
      addToast(err?.message || t('supervisor.studentsPage.errorSave'), 'error');
    } finally {
      setSavingAtt(false);
    }
  };

  const submitNote = async (e) => {
    e.preventDefault();
    if (!noteForm.student_id || !noteForm.note.trim()) {
      addToast(t('supervisor.studentsPage.errorStudentAndNote'), 'error');
      return;
    }
    setSavingNote(true);
    try {
      await addDisciplineNote(noteForm);
      addToast(t('supervisor.studentsPage.toastDisciplineSaved'));
      setNoteForm({ ...noteForm, note: '', student_id: '' });
    } catch (err) {
      addToast(err?.message || t('supervisor.studentsPage.errorSave'), 'error');
    } finally {
      setSavingNote(false);
    }
  };

  const ATT_STATUS_OPTIONS = useMemo(() => [
    { value: 'absent', label: t('supervisor.studentsPage.statusAbsent') },
    { value: 'justified', label: t('supervisor.studentsPage.statusJustified') },
  ], [t]);

  const NOTE_TYPE_OPTIONS = useMemo(() => [
    { value: 'lateness', label: t('supervisor.studentsPage.noteLateness') },
    { value: 'incident', label: t('supervisor.studentsPage.noteIncident') },
    { value: 'excellence', label: t('supervisor.studentsPage.noteExcellence') },
    { value: 'other', label: t('supervisor.studentsPage.noteOther') },
  ], [t]);

  const NOTE_TYPE_MAP = useMemo(() => ({
    lateness: t('supervisor.studentsPage.noteLateness'),
    incident: t('supervisor.studentsPage.noteIncident'),
    excellence: t('supervisor.studentsPage.noteExcellence'),
    other: t('supervisor.studentsPage.noteOther'),
  }), [t]);

  const listCols = useMemo(() => [
    { key: 'matricule', label: t('supervisor.studentsPage.colMatricule') },
    {
      key: 'name',
      label: t('supervisor.studentsPage.colStudent'),
      render: (r) => `${r.first_name} ${r.last_name}`,
    },
    { key: 'class', label: t('supervisor.studentsPage.colClass'), render: (r) => className(r.class_id) },
    {
      key: 'behaviour',
      label: t('supervisor.studentsPage.colBehaviour'),
      render: (r) => (
        <span className={`status-pill status-pill--${r.behaviour_status === 'good' ? 'paid' : 'late'}`}>
          {r.behaviour_status === 'good' ? t('supervisor.studentsPage.behaviourGood') : t('supervisor.studentsPage.behaviourWatch')}
        </span>
      ),
    },
  ], [t, className]);

  const attCols = useMemo(() => [
    { key: 'date', label: t('supervisor.studentsPage.colDate') },
    { key: 'student', label: t('supervisor.studentsPage.colStudent'), render: (r) => studentName(r.student_id) },
    {
      key: 'status',
      label: t('supervisor.studentsPage.colAttStatus'),
      render: (r) => (
        <span className={`status-pill ${r.is_justified ? 'status-pill--active' : 'status-pill--warning'}`}>
          {r.is_justified ? t('supervisor.studentsPage.justified') : t('supervisor.studentsPage.notJustified')}
        </span>
      ),
    },
  ], [t, studentName]);

  const noteCols = useMemo(() => [
    { key: 'date', label: t('supervisor.studentsPage.colDate') },
    { key: 'student', label: t('supervisor.studentsPage.colStudent'), render: (r) => studentName(r.student_id) },
    { key: 'type', label: t('supervisor.studentsPage.colType'), render: (r) => NOTE_TYPE_MAP[r.type] || r.type },
    { key: 'note', label: t('supervisor.studentsPage.colObservation') },
  ], [t, studentName, NOTE_TYPE_MAP]);

  return (
    <div className="page">
      <header className="page-header">
        <h1>{t('supervisor.studentsPage.title')}</h1>
        <p className="page-header__sub">
          {t('supervisor.studentsPage.subtitle')}
        </p>
      </header>

      <ClassSelector className="child-selector--spaced" />

      <div className="tabs">
        <button type="button" className={`tabs__btn ${tab === 'list' ? 'tabs__btn--active' : ''}`} onClick={() => setTab('list')}>
          {t('supervisor.studentsPage.tabList')}
        </button>
        <button type="button" className={`tabs__btn ${tab === 'attendance' ? 'tabs__btn--active' : ''}`} onClick={() => setTab('attendance')}>
          {t('supervisor.studentsPage.tabAttendance')}
        </button>
        <button type="button" className={`tabs__btn ${tab === 'discipline' ? 'tabs__btn--active' : ''}`} onClick={() => setTab('discipline')}>
          {t('supervisor.studentsPage.tabDiscipline')}
        </button>
      </div>

      {tab === 'list' && <DataTable columns={listCols} rows={classStudents} emptyMessage={t('supervisor.studentsPage.emptyStudents')} />}

      {tab === 'attendance' && (
        <>
          <GlassCard className="form-card">
            <h2>{t('supervisor.studentsPage.attendanceFormTitle')}</h2>
            <form className="form-grid" onSubmit={submitAtt}>
              <label className="field">
                <span>{t('supervisor.studentsPage.labelStudent')}</span>
                <select
                  value={attForm.student_id}
                  onChange={(e) => setAttForm({ ...attForm, student_id: e.target.value })}
                >
                  <option value="">— {t('common.chooseSelect')} —</option>
                  {classStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.first_name} {s.last_name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>{t('supervisor.studentsPage.labelDate')}</span>
                <input
                  type="date"
                  value={attForm.date}
                  onChange={(e) => setAttForm({ ...attForm, date: e.target.value })}
                />
              </label>
              <label className="field">
                <span>{t('supervisor.studentsPage.labelStatus')}</span>
                <select
                  value={attForm.status}
                  onChange={(e) => setAttForm({ ...attForm, status: e.target.value })}
                >
                  {ATT_STATUS_OPTIONS.map(({ value, label }) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
              <button type="submit" className="btn btn--primary" disabled={savingAtt}>
                {savingAtt ? t('supervisor.studentsPage.btnSaving') : t('supervisor.studentsPage.btnSaveAbsence')}
              </button>
            </form>
          </GlassCard>
          <DataTable columns={attCols} rows={classAttendance} emptyMessage={t('supervisor.studentsPage.emptyAttendance')} />
        </>
      )}

      {tab === 'discipline' && (
        <>
          <GlassCard className="form-card">
            <h2>{t('supervisor.studentsPage.disciplineFormTitle')}</h2>
            <form className="form-grid" onSubmit={submitNote}>
              <label className="field">
                <span>{t('supervisor.studentsPage.labelStudent')}</span>
                <select
                  value={noteForm.student_id}
                  onChange={(e) => setNoteForm({ ...noteForm, student_id: e.target.value })}
                >
                  <option value="">— {t('common.chooseSelect')} —</option>
                  {classStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.first_name} {s.last_name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>{t('supervisor.studentsPage.labelType')}</span>
                <select
                  value={noteForm.type}
                  onChange={(e) => setNoteForm({ ...noteForm, type: e.target.value })}
                >
                  {NOTE_TYPE_OPTIONS.map(({ value, label }) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
              <label className="field field--full">
                <span>{t('supervisor.studentsPage.labelObservation')}</span>
                <textarea
                  rows={3}
                  value={noteForm.note}
                  onChange={(e) => setNoteForm({ ...noteForm, note: e.target.value })}
                />
              </label>
              <button type="submit" className="btn btn--primary" disabled={savingNote}>
                {savingNote ? t('supervisor.studentsPage.btnSaving') : t('supervisor.studentsPage.btnSaveIncident')}
              </button>
            </form>
          </GlassCard>
          <DataTable columns={noteCols} rows={classNotes} emptyMessage={t('supervisor.studentsPage.emptyDiscipline')} />
        </>
      )}
    </div>
  );
}
