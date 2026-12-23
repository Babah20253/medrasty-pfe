import React, { useMemo, useState } from 'react';
import { useTeacher } from '../../context/TeacherContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import { DeleteIconButton, EditIconButton } from '../../components/actions/RowActionButtons';
import ClassSelector from '../../components/teacher/ClassSelector';

export default function TeacherGradesPage() {
  const {
    school, selectedClass, grades, classStudents,
    assignments, periods, structuredSubjects,
    addGrade, updateGrade, deleteGrade,
  } = useTeacher();
  const { addToast } = useToast();
  const { t } = useLanguage();

  const isUniversity = school?.type === 'university';

  const EMPTY_FORM = {
    student_id: '',
    subject_id: '',
    structured_subject_id: '',
    period_id: '',
    type: 'test',
    test_number: '',
    score: '',
  };

  const [form, setForm] = useState(EMPTY_FORM);
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);

  // Matières de l'enseignant pour la classe sélectionnée
  const classSubjects = useMemo(() => {
    if (!selectedClass) return [];
    const seen = new Set();
    return assignments
      .filter((a) => a.class_id === selectedClass.id)
      .filter((a) => { const k = a.subject_id; if (seen.has(k)) return false; seen.add(k); return true; })
      .map((a) => ({ id: a.subject_id, name: a.subject_name }));
  }, [assignments, selectedClass]);

  // Matières structurées pour la matière sélectionnée (université)
  const relatedStructured = useMemo(() => {
    if (!form.subject_id) return structuredSubjects;
    return structuredSubjects.filter((ss) => ss.subject_id === Number(form.subject_id));
  }, [structuredSubjects, form.subject_id]);

  // academic_year depuis les assignments
  const academicYearId = useMemo(() => {
    const a = assignments.find((x) => x.class_id === selectedClass?.id);
    return a?.academic_year_id ?? null;
  }, [assignments, selectedClass]);

  const classStudentsInClass = useMemo(
    () => (selectedClass ? classStudents.filter((s) => s.class_id === selectedClass.id) : []),
    [classStudents, selectedClass]
  );

  const classGrades = useMemo(
    () => grades.filter((g) => {
      const st = classStudents.find((s) => s.id === g.student_id);
      return st && st.class_id === selectedClass?.id;
    }),
    [grades, classStudents, selectedClass]
  );

  const studentName = (id) => {
    const s = classStudents.find((x) => x.id === id);
    return s ? (s.full_name || `${s.first_name} ${s.last_name}`.trim()) : `#${id}`;
  };

  const resetForm = () => { setForm(EMPTY_FORM); setEditId(null); };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.student_id || !form.subject_id || !form.period_id || form.score === '') {
      addToast(t('teacher.gradesPage.errorRequired'), 'error');
      return;
    }
    if (!isUniversity && form.type === 'test' && !form.test_number) {
      addToast(t('teacher.gradesPage.errorTestNumber'), 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        student_id: form.student_id,
        subject_id: form.subject_id,
        structured_subject_id: form.structured_subject_id || null,
        period_id: form.period_id,
        academic_year: academicYearId,
        type: form.type,
        score: form.score,
        ...(form.type === 'test' && form.test_number ? { test_number: Number(form.test_number) } : {}),
      };
      if (editId) {
        await updateGrade(editId, payload);
        addToast(t('teacher.gradesPage.toastUpdated'));
        setEditId(null);
      } else {
        await addGrade(payload);
        addToast(t('teacher.gradesPage.toastSaved'));
      }
      resetForm();
    } catch (err) {
      addToast(err?.message || t('common.error'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const columns = useMemo(() => [
    { key: 'student', label: t('teacher.gradesPage.colStudent'), render: (r) => studentName(r.student_id) },
    { key: 'subject', label: t('teacher.gradesPage.colSubject'), render: (r) => r.subject || '—' },
    {
      key: 'type',
      label: t('teacher.gradesPage.colType'),
      render: (r) => r.type === 'exam'
        ? t('teacher.gradesPage.colTypeExam')
        : `${t('teacher.gradesPage.typeTest')}${r.test_number ? ` n°${r.test_number}` : ''}`,
    },
    { key: 'period', label: t('teacher.gradesPage.colPeriod'), render: (r) => r.period_name || '—' },
    {
      key: 'score',
      label: t('teacher.gradesPage.colScore'),
      render: (r) => <strong>{Number(r.score).toFixed(2)}</strong>,
    },
    {
      key: 'actions',
      label: t('common.actions'),
      render: (r) => (
        <div className="table-actions">
          <EditIconButton
            onClick={() => {
              setEditId(r.id);
              setForm({
                student_id: r.student_id,
                subject_id: r.subject_id || '',
                structured_subject_id: '',
                period_id: r.period_id || '',
                type: r.type,
                test_number: r.test_number || '',
                score: r.score,
              });
            }}
          />
          <DeleteIconButton
            onClick={async () => {
              try {
                await deleteGrade(r.id);
                addToast(t('teacher.gradesPage.toastDeleted'));
              } catch (err) {
                addToast(err?.message || t('common.error'), 'error');
              }
            }}
          />
        </div>
      ),
    },
  ], [t, studentName, deleteGrade, addToast]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!selectedClass) {
    return (
      <div className="page">
        <header className="page-header"><h1>{t('teacher.gradesPage.title')}</h1></header>
        <ClassSelector />
        <p className="empty-msg" style={{ marginTop: '1rem' }}>{t('teacher.gradesPage.selectClassPrompt')}</p>
      </div>
    );
  }

  return (
    <div className="page">
      <header className="page-header">
        <h1>{t('teacher.gradesPage.title')} — {selectedClass.name}</h1>
        <p className="page-header__sub">
          {t('teacher.gradesPage.subtitle')}{' '}
          {isUniversity ? t('teacher.gradesPage.subtitleUniv') : t('teacher.gradesPage.subtitleSchool')}
        </p>
      </header>

      <ClassSelector className="child-selector--spaced" />

      <GlassCard className="form-card">
        <h2>{editId ? t('teacher.gradesPage.formEdit') : t('teacher.gradesPage.formAdd')}</h2>
        <form className="form-grid" onSubmit={submit}>
          <label className="field">
            <span>{t('teacher.gradesPage.labelStudent')}</span>
            <select
              value={form.student_id}
              onChange={(e) => setForm({ ...form, student_id: e.target.value })}
              disabled={Boolean(editId)}
            >
              <option value="">{t('common.chooseSelect')}</option>
              {classStudentsInClass.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name || `${s.first_name} ${s.last_name}`.trim()}
                  {s.call_number ? ` (n°${s.call_number})` : ''}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>{t('teacher.gradesPage.labelSubject')}</span>
            <select
              value={form.subject_id}
              onChange={(e) => setForm({ ...form, subject_id: e.target.value, structured_subject_id: '' })}
              disabled={Boolean(editId)}
            >
              <option value="">{t('common.chooseSelect')}</option>
              {classSubjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </label>

          {isUniversity && relatedStructured.length > 0 && (
            <label className="field">
              <span>{t('teacher.gradesPage.labelStructuredSubject')}</span>
              <select
                value={form.structured_subject_id}
                onChange={(e) => setForm({ ...form, structured_subject_id: e.target.value })}
              >
                <option value="">{t('teacher.gradesPage.optOptional')}</option>
                {relatedStructured.map((ss) => (
                  <option key={ss.id} value={ss.id}>{ss.name}</option>
                ))}
              </select>
            </label>
          )}

          <label className="field">
            <span>{t('teacher.gradesPage.labelPeriod')}</span>
            <select
              value={form.period_id}
              onChange={(e) => setForm({ ...form, period_id: e.target.value })}
            >
              <option value="">{t('common.chooseSelect')}</option>
              {periods.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>{t('teacher.gradesPage.labelType')}</span>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value, test_number: '' })}>
              <option value="test">{t('teacher.gradesPage.typeTest')}</option>
              <option value="exam">{t('teacher.gradesPage.typeExam')}</option>
            </select>
          </label>

          {!isUniversity && form.type === 'test' && (
            <label className="field">
              <span>{t('teacher.gradesPage.labelTestNumber')}</span>
              <select value={form.test_number} onChange={(e) => setForm({ ...form, test_number: e.target.value })}>
                <option value="">—</option>
                <option value="1">{t('teacher.gradesPage.test1')}</option>
                <option value="2">{t('teacher.gradesPage.test2')}</option>
                <option value="3">{t('teacher.gradesPage.test3')}</option>
              </select>
            </label>
          )}

          <label className="field">
            <span>{t('teacher.gradesPage.labelScore')}</span>
            <input
              type="number"
              min="0"
              max="20"
              step="0.25"
              value={form.score}
              onChange={(e) => setForm({ ...form, score: e.target.value })}
              placeholder="Ex. 14.50"
            />
          </label>

          <div className="form-actions" style={{ gridColumn: '1/-1' }}>
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? t('common.saving') : editId ? t('teacher.gradesPage.btnUpdate') : t('teacher.gradesPage.btnSave')}
            </button>
            {editId && (
              <button type="button" className="btn btn--ghost" onClick={resetForm}>{t('common.cancel')}</button>
            )}
          </div>
        </form>
      </GlassCard>

      <DataTable columns={columns} rows={classGrades} emptyMessage={t('teacher.gradesPage.emptyMessage')} />
    </div>
  );
}
