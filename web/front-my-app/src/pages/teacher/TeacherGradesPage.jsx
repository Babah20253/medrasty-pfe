import React, { useMemo, useState } from 'react';
import { useTeacher } from '../../context/TeacherContext';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import { EditIconButton } from '../../components/actions/RowActionButtons';
import ClassSelector from '../../components/teacher/ClassSelector';

export default function TeacherGradesPage() {
  const {
    selectedClass,
    profile,
    grades,
    classStudents,
    evaluations,
    addGrade,
    updateGrade,
    publishGrade,
    addEvaluation,
  } = useTeacher();
  const { addToast } = useToast();

  const [tab, setTab] = useState('grades');
  const [gradeForm, setGradeForm] = useState({
    student_id: '',
    term: 'Trimestre 2',
    type: 'Contrôle',
    score: '',
    max_score: 20,
    publish: false,
  });
  const [editGradeId, setEditGradeId] = useState(null);
  const [evalForm, setEvalForm] = useState({
    student_id: '',
    term: 'Trimestre 2',
    academic_note: '',
    behaviour_note: '',
  });

  const classGrades = useMemo(
    () => (selectedClass ? grades.filter((g) => g.class_id === selectedClass.id) : []),
    [grades, selectedClass]
  );

  const studentsInClass = useMemo(
    () => (selectedClass ? classStudents.filter((s) => s.class_id === selectedClass.id) : []),
    [classStudents, selectedClass]
  );

  const studentName = (id) => {
    const s = classStudents.find((x) => x.id === id);
    return s ? `${s.first_name} ${s.last_name}` : `#${id}`;
  };

  const submitGrade = (e) => {
    e.preventDefault();
    if (!gradeForm.student_id || gradeForm.score === '') {
      addToast('Élève et note requis.', 'error');
      return;
    }
    const payload = {
      ...gradeForm,
      class_id: selectedClass.id,
      subject: profile.subject,
    };
    if (editGradeId) {
      updateGrade(editGradeId, {
        score: gradeForm.score,
        max_score: gradeForm.max_score,
        term: gradeForm.term,
        type: gradeForm.type,
        status: gradeForm.publish ? 'published' : 'draft',
      });
      addToast('Note mise à jour.');
      setEditGradeId(null);
    } else {
      addGrade(payload);
      addToast(gradeForm.publish ? 'Note publiée.' : 'Note enregistrée (brouillon).');
    }
    setGradeForm({
      student_id: '',
      term: 'Trimestre 2',
      type: 'Contrôle',
      score: '',
      max_score: 20,
      publish: false,
    });
  };

  const submitEval = (e) => {
    e.preventDefault();
    if (!evalForm.student_id) return;
    addEvaluation({ ...evalForm, class_id: selectedClass.id });
    addToast('Appréciation enregistrée (visible direction & parents).');
    setEvalForm({ student_id: '', term: 'Trimestre 2', academic_note: '', behaviour_note: '' });
  };

  const gradeColumns = [
    { key: 'student', label: 'Élève', render: (r) => studentName(r.student_id) },
    { key: 'term', label: 'Période' },
    { key: 'type', label: 'Type' },
    {
      key: 'score',
      label: 'Note',
      render: (r) => `${r.score}/${r.max_score}`,
    },
    {
      key: 'status',
      label: 'Statut',
      render: (r) => (
        <span className={`status-pill status-pill--${r.status === 'published' ? 'paid' : 'pending'}`}>
          {r.status === 'published' ? 'Publiée' : 'Brouillon'}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="table-actions">
          <EditIconButton
            onClick={() => {
              setEditGradeId(r.id);
              setGradeForm({
                student_id: r.student_id,
                term: r.term,
                type: r.type,
                score: r.score,
                max_score: r.max_score,
                publish: r.status === 'published',
              });
              setTab('grades');
            }}
          />
          {r.status === 'draft' && (
            <button
              type="button"
              className="btn btn--sm btn--primary"
              onClick={() => {
                publishGrade(r.id);
                addToast('Note publiée.');
              }}
            >
              Publier
            </button>
          )}
        </div>
      ),
    },
  ];

  const evalColumns = [
    { key: 'student', label: 'Élève', render: (r) => studentName(r.student_id) },
    { key: 'term', label: 'Période' },
    { key: 'academic_note', label: 'Appréciation académique' },
    { key: 'behaviour_note', label: 'Comportement' },
  ];

  const classEvals = evaluations.filter((e) => selectedClass && e.class_id === selectedClass.id);

  if (!selectedClass) {
    return (
      <div className="page">
        <p className="empty-msg">Aucune classe sélectionnée.</p>
      </div>
    );
  }

  return (
    <div className="page">
      <header className="page-header">
        <h1>Notes & évaluations</h1>
        <p className="page-header__sub">
          Saisie, modification et publication des notes — appréciations par élève.
        </p>
      </header>

      <ClassSelector className="child-selector--spaced" />

      <div className="tabs">
        <button
          type="button"
          className={`tabs__btn ${tab === 'grades' ? 'tabs__btn--active' : ''}`}
          onClick={() => setTab('grades')}
        >
          Notes
        </button>
        <button
          type="button"
          className={`tabs__btn ${tab === 'evaluations' ? 'tabs__btn--active' : ''}`}
          onClick={() => setTab('evaluations')}
        >
          Appréciations
        </button>
      </div>

      {tab === 'grades' && (
        <>
          <GlassCard className="form-card">
            <h2>{editGradeId ? 'Modifier la note' : 'Saisir une note'}</h2>
            <form className="form-grid" onSubmit={submitGrade}>
              <label className="field">
                <span>Élève</span>
                <select
                  value={gradeForm.student_id}
                  onChange={(e) => setGradeForm({ ...gradeForm, student_id: e.target.value })}
                  disabled={Boolean(editGradeId)}
                >
                  <option value="">— Choisir —</option>
                  {studentsInClass.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.first_name} {s.last_name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Période</span>
                <input
                  value={gradeForm.term}
                  onChange={(e) => setGradeForm({ ...gradeForm, term: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Type</span>
                <select
                  value={gradeForm.type}
                  onChange={(e) => setGradeForm({ ...gradeForm, type: e.target.value })}
                >
                  <option value="Contrôle">Contrôle</option>
                  <option value="Oral">Oral</option>
                  <option value="Devoir">Devoir</option>
                  <option value="Examen">Examen</option>
                </select>
              </label>
              <label className="field">
                <span>Note</span>
                <input
                  type="number"
                  min="0"
                  value={gradeForm.score}
                  onChange={(e) => setGradeForm({ ...gradeForm, score: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Sur</span>
                <input
                  type="number"
                  min="1"
                  value={gradeForm.max_score}
                  onChange={(e) => setGradeForm({ ...gradeForm, max_score: e.target.value })}
                />
              </label>
              <label className="field field--checkbox">
                <input
                  type="checkbox"
                  checked={gradeForm.publish}
                  onChange={(e) => setGradeForm({ ...gradeForm, publish: e.target.checked })}
                />
                <span>Publier immédiatement</span>
              </label>
              <div className="form-actions">
                <button type="submit" className="btn btn--primary">
                  {editGradeId ? 'Enregistrer' : 'Ajouter'}
                </button>
                {editGradeId && (
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={() => {
                      setEditGradeId(null);
                      setGradeForm({
                        student_id: '',
                        term: 'Trimestre 2',
                        type: 'Contrôle',
                        score: '',
                        max_score: 20,
                        publish: false,
                      });
                    }}
                  >
                    Annuler
                  </button>
                )}
              </div>
            </form>
          </GlassCard>
          <DataTable columns={gradeColumns} rows={classGrades} emptyMessage="Aucune note." />
        </>
      )}

      {tab === 'evaluations' && (
        <>
          <GlassCard className="form-card">
            <h2>Appréciation élève</h2>
            <form className="form-grid" onSubmit={submitEval}>
              <label className="field">
                <span>Élève</span>
                <select
                  value={evalForm.student_id}
                  onChange={(e) => setEvalForm({ ...evalForm, student_id: e.target.value })}
                >
                  <option value="">— Choisir —</option>
                  {studentsInClass.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.first_name} {s.last_name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Période</span>
                <input
                  value={evalForm.term}
                  onChange={(e) => setEvalForm({ ...evalForm, term: e.target.value })}
                />
              </label>
              <label className="field field--full">
                <span>Appréciation académique</span>
                <textarea
                  rows={3}
                  value={evalForm.academic_note}
                  onChange={(e) => setEvalForm({ ...evalForm, academic_note: e.target.value })}
                />
              </label>
              <label className="field field--full">
                <span>Comportement</span>
                <textarea
                  rows={2}
                  value={evalForm.behaviour_note}
                  onChange={(e) => setEvalForm({ ...evalForm, behaviour_note: e.target.value })}
                />
              </label>
              <button type="submit" className="btn btn--primary">
                Enregistrer l&apos;appréciation
              </button>
            </form>
          </GlassCard>
          <DataTable columns={evalColumns} rows={classEvals} emptyMessage="Aucune appréciation." />
        </>
      )}
    </div>
  );
}
