import React, { useMemo, useState } from 'react';
import { useTeacher } from '../../context/TeacherContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import ClassSelector from '../../components/teacher/ClassSelector';

export default function TeacherHomeworkPage() {
  const { classes, selectedClass, profile, homework, classStudents, addHomework, reviewHomeworkSubmission } =
    useTeacher();
  const { addToast } = useToast();
  const { t } = useLanguage();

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
      addToast(t('teacher.homeworkPage.errorRequired'), 'error');
      return;
    }
    addHomework({ ...form, class_id: classId, subject: profile.subject });
    addToast(t('teacher.homeworkPage.toastCreated'));
    setForm({ class_id: '', title: '', description: '', due_date: '' });
  };

  const saveReview = (homeworkId, studentId) => {
    reviewHomeworkSubmission(homeworkId, studentId, {
      status: 'graded',
      grade: review.grade,
      feedback: review.feedback,
    });
    addToast(t('teacher.homeworkPage.toastReviewSaved'));
    setExpandedId(null);
    setReview({ grade: '', feedback: '' });
  };

  const listColumns = useMemo(() => [
    { key: 'title', label: t('teacher.homeworkPage.colTitle') },
    { key: 'class', label: t('teacher.homeworkPage.colClass'), render: (r) => classes.find((c) => c.id === r.class_id)?.name },
    { key: 'due_date', label: t('teacher.homeworkPage.colDueDate') },
    {
      key: 'submissions',
      label: t('teacher.homeworkPage.colSubmissions'),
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
          {expandedId === r.id ? t('teacher.homeworkPage.btnClose') : t('teacher.homeworkPage.btnCorrect')}
        </button>
      ),
    },
  ], [t, classes, expandedId]);

  return (
    <div className="page">
      <header className="page-header">
        <h1>{t('teacher.homeworkPage.title')}</h1>
        <p className="page-header__sub">
          {t('teacher.homeworkPage.subtitle')}
        </p>
      </header>

      <GlassCard className="form-card">
        <h2>{t('teacher.homeworkPage.formTitle')}</h2>
        <form className="form-grid" onSubmit={submitCreate}>
          <label className="field">
            <span>{t('teacher.homeworkPage.labelClass')}</span>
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
            <span>{t('teacher.homeworkPage.labelTitle')}</span>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </label>
          <label className="field">
            <span>{t('teacher.homeworkPage.labelDueDate')}</span>
            <input
              type="date"
              value={form.due_date}
              onChange={(e) => setForm({ ...form, due_date: e.target.value })}
            />
          </label>
          <label className="field field--full">
            <span>{t('teacher.homeworkPage.labelInstructions')}</span>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </label>
          <button type="submit" className="btn btn--primary">
            {t('teacher.homeworkPage.btnPublish')}
          </button>
        </form>
      </GlassCard>

      <ClassSelector className="child-selector--spaced" />

      <DataTable columns={listColumns} rows={classHomework} emptyMessage={t('teacher.homeworkPage.emptyMessage')} />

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
                          {t('teacher.homeworkPage.statusLabel')}{' '}
                          <span className={`status-pill status-pill--${sub.status === 'graded' ? 'paid' : sub.status === 'submitted' ? 'pending' : 'inactive'}`}>
                            {sub.status === 'graded'
                              ? `${t('teacher.homeworkPage.statusGraded').replace('{grade}', sub.grade)}`
                              : sub.status === 'submitted'
                                ? t('teacher.homeworkPage.statusSubmitted')
                                : t('teacher.homeworkPage.statusPending')}
                          </span>
                        </p>
                        {sub.feedback && <em>{sub.feedback}</em>}
                      </div>
                      {(sub.status === 'submitted' || sub.status === 'graded') && (
                        <div className="inline-add">
                          <input
                            type="number"
                            placeholder={t('teacher.homeworkPage.placeholderGrade')}
                            value={review.grade}
                            onChange={(e) => setReview({ ...review, grade: e.target.value })}
                          />
                          <input
                            placeholder={t('teacher.homeworkPage.placeholderComment')}
                            value={review.feedback}
                            onChange={(e) => setReview({ ...review, feedback: e.target.value })}
                          />
                          <button
                            type="button"
                            className="btn btn--sm btn--primary"
                            onClick={() => saveReview(hw.id, sub.student_id)}
                          >
                            {t('teacher.homeworkPage.btnSaveReview')}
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
