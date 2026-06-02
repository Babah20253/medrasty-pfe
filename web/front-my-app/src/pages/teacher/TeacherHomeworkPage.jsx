import React, { useMemo, useState } from 'react';
import { useTeacher } from '../../context/TeacherContext';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import ClassSelector from '../../components/teacher/ClassSelector';

export default function TeacherHomeworkPage() {
  const { classes, selectedClass, profile, homework, classStudents, addHomework, reviewHomeworkSubmission } =
    useTeacher();
  const { addToast } = useToast();

  const [form, setForm] = useState({
    class_id: '',
    title: '',
    description: '',
    due_date: '',
  });
  const [expandedId, setExpandedId] = useState(null);
  const [review, setReview] = useState({ grade: '', feedback: '' });

  const classHomework = useMemo(
    () => (selectedClass ? homework.filter((h) => h.class_id === selectedClass.id) : homework),
    [homework, selectedClass]
  );

  const studentName = (id) => {
    const s = classStudents.find((x) => x.id === id);
    return s ? `${s.first_name} ${s.last_name}` : `#${id}`;
  };

  const submitCreate = (e) => {
    e.preventDefault();
    const classId = form.class_id || selectedClass?.id;
    if (!classId || !form.title.trim() || !form.due_date) {
      addToast('Classe, titre et date limite requis.', 'error');
      return;
    }
    addHomework({ ...form, class_id: classId, subject: profile.subject });
    addToast('Devoir créé et visible pour les élèves / parents.');
    setForm({ class_id: '', title: '', description: '', due_date: '' });
  };

  const saveReview = (homeworkId, studentId) => {
    reviewHomeworkSubmission(homeworkId, studentId, {
      status: 'graded',
      grade: review.grade,
      feedback: review.feedback,
    });
    addToast('Correction enregistrée.');
    setExpandedId(null);
    setReview({ grade: '', feedback: '' });
  };

  const listColumns = [
    { key: 'title', label: 'Devoir' },
    { key: 'class', label: 'Classe', render: (r) => classes.find((c) => c.id === r.class_id)?.name },
    { key: 'due_date', label: 'À rendre le' },
    {
      key: 'submissions',
      label: 'Rendus',
      render: (r) => {
        const done = r.submissions.filter((s) => s.status === 'submitted' || s.status === 'graded').length;
        return `${done}/${r.submissions.length}`;
      },
    },
    {
      key: 'actions',
      label: '',
      render: (r) => (
        <button
          type="button"
          className="btn btn--sm btn--ghost"
          onClick={() => setExpandedId(expandedId === r.id ? null : r.id)}
        >
          {expandedId === r.id ? 'Fermer' : 'Corriger'}
        </button>
      ),
    },
  ];

  return (
    <div className="page">
      <header className="page-header">
        <h1>Devoirs & travaux</h1>
        <p className="page-header__sub">
          Créer des devoirs et corriger les rendus des élèves.
        </p>
      </header>

      <GlassCard className="form-card">
        <h2>Créer un devoir</h2>
        <form className="form-grid" onSubmit={submitCreate}>
          <label className="field">
            <span>Classe</span>
            <select
              value={form.class_id || selectedClass?.id || ''}
              onChange={(e) => setForm({ ...form, class_id: e.target.value })}
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Titre</span>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </label>
          <label className="field">
            <span>Date limite</span>
            <input
              type="date"
              value={form.due_date}
              onChange={(e) => setForm({ ...form, due_date: e.target.value })}
            />
          </label>
          <label className="field field--full">
            <span>Consignes</span>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </label>
          <button type="submit" className="btn btn--primary">
            Publier le devoir
          </button>
        </form>
      </GlassCard>

      <ClassSelector className="child-selector--spaced" />

      <DataTable columns={listColumns} rows={classHomework} emptyMessage="Aucun devoir." />

      {expandedId && (
        <GlassCard style={{ marginTop: '1rem' }}>
          {(() => {
            const hw = homework.find((h) => h.id === expandedId);
            if (!hw) return null;
            return (
              <>
                <h3 className="card-title">{hw.title}</h3>
                <p className="text-muted">{hw.description}</p>
                <ul className="transfer-list">
                  {hw.submissions.map((sub) => (
                    <li key={sub.student_id} className="transfer-list__item">
                      <div>
                        <strong>{studentName(sub.student_id)}</strong>
                        <p>
                          Statut :{' '}
                          <span className={`status-pill status-pill--${sub.status === 'graded' ? 'paid' : sub.status === 'submitted' ? 'pending' : 'inactive'}`}>
                            {sub.status === 'graded'
                              ? `Noté ${sub.grade}/20`
                              : sub.status === 'submitted'
                                ? 'Rendu — à corriger'
                                : 'En attente'}
                          </span>
                        </p>
                        {sub.feedback && <em>{sub.feedback}</em>}
                      </div>
                      {(sub.status === 'submitted' || sub.status === 'graded') && (
                        <div className="inline-add">
                          <input
                            type="number"
                            placeholder="Note"
                            value={review.grade}
                            onChange={(e) => setReview({ ...review, grade: e.target.value })}
                          />
                          <input
                            placeholder="Commentaire"
                            value={review.feedback}
                            onChange={(e) => setReview({ ...review, feedback: e.target.value })}
                          />
                          <button
                            type="button"
                            className="btn btn--sm btn--primary"
                            onClick={() => saveReview(hw.id, sub.student_id)}
                          >
                            Enregistrer
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            );
          })()}
        </GlassCard>
      )}
    </div>
  );
}
