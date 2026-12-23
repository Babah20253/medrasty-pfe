import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTeacher } from '../../context/TeacherContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import GlassCard from '../../components/GlassCard';

// Step 1: context selection
// Step 2: student-by-student grade entry

export default function TeacherGradebookFormPage() {
  const { school, formOptions, academicYear, fetchGradebook, saveBatchGrades } = useTeacher();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [loadingGradebook, setLoadingGradebook] = useState(false);
  const [detectedSchoolType, setDetectedSchoolType] = useState(null);

  // Priorité : school_type détecté depuis form-options (via réponse fetchGradebook), sinon school context
  const isUniversity = (detectedSchoolType ?? school?.type) === 'university';

  // Step 1 selections
  const [selectedClassId, setSelectedClassId] = useState(searchParams.get('class_id') || '');
  const [selectedSubjectId, setSelectedSubjectId] = useState(searchParams.get('subject_id') || '');
  const [selectedPeriodId, setSelectedPeriodId] = useState(searchParams.get('period_id') || '');

  // Step 2 data
  const [students, setStudents] = useState([]);
  const [formFields, setFormFields] = useState([]); // e.g. ["test_1","test_2","test_3","exam"]
  const [currentIndex, setCurrentIndex] = useState(0);
  const [grades, setGrades] = useState({}); // { [student_id]: { test_1, test_2, test_3, exam, can_edit } }

  // ---- Options depuis teacher-form-options ----

  /* Classes uniques */
  const classOptions = useMemo(() => {
    const map = {};
    formOptions.forEach((o) => {
      if (o.class_id && !map[o.class_id])
        map[o.class_id] = { id: o.class_id, name: o.class_name };
    });
    return Object.values(map);
  }, [formOptions]);

  /* Matières pour la classe sélectionnée */
  const subjectOptions = useMemo(() => {
    return formOptions
      .filter((o) => !selectedClassId || String(o.class_id) === String(selectedClassId))
      .map((o) => ({ id: o.subject_id, name: o.subject_name }))
      .filter((v, i, arr) => arr.findIndex((x) => x.id === v.id) === i);
  }, [formOptions, selectedClassId]);

  /* Périodes pour la classe + matière sélectionnées — viennent directement du backend */
  const periodOptions = useMemo(() => {
    const item = formOptions.find(
      (o) => String(o.class_id) === String(selectedClassId) && String(o.subject_id) === String(selectedSubjectId)
    );
    return item?.periods || [];
  }, [formOptions, selectedClassId, selectedSubjectId]);

  /* L'item sélectionné → donne l'academic_year_id */
  const selectedItem = useMemo(() => formOptions.find(
    (o) => String(o.class_id) === String(selectedClassId) && String(o.subject_id) === String(selectedSubjectId)
  ), [formOptions, selectedClassId, selectedSubjectId]);

  // ---- Step 1 submit ----
  const handleStart = async () => {
    if (!selectedClassId || !selectedSubjectId || !selectedPeriodId) {
      addToast(t('teacher.gradebookFormPage.errorSelectAll'), 'error');
      return;
    }
    const academicYearId = selectedItem?.academic_year_id || academicYear?.id;
    setLoadingGradebook(true);
    try {
      const response = await fetchGradebook(selectedClassId, selectedSubjectId, selectedPeriodId, academicYearId);
      const rows = Array.isArray(response?.rows) ? response.rows : (Array.isArray(response) ? response : []);
      if (response?.school_type) setDetectedSchoolType(response.school_type);
      const isUniv = (response?.school_type ?? school?.type) === 'university';
      const fields = response?.form_fields || (isUniv ? ['test_1', 'exam'] : ['test_1', 'test_2', 'test_3', 'exam']);
      setFormFields(fields);
      const sorted = [...rows].sort((a, b) => {
        if (isUniversity) return 0;
        return (a.call_number ?? 9999) - (b.call_number ?? 9999);
      });
      setStudents(sorted);
      /* Pre-fill : actions.can_edit est un seul booléen (pas par champ) */
      const initial = {};
      sorted.forEach((s) => {
        const sid = s.student_id || s.id;
        /* can_add = nouveau, can_edit = modifier existant — les deux permettent la saisie */
        const canEdit = s.actions?.can_add === true || s.actions?.can_edit === true;
        initial[sid] = {
          test_1: s.values?.test_1 ?? '',
          test_2: s.values?.test_2 ?? '',
          test_3: s.values?.test_3 ?? '',
          exam:   s.values?.exam   ?? '',
          can_edit: canEdit,
        };
      });
      setGrades(initial);
      setCurrentIndex(0);
      setStep(2);
    } catch (err) {
      addToast(t('teacher.gradebookFormPage.toastErrorLoad'), 'error');
    } finally {
      setLoadingGradebook(false);
    }
  };

  // ---- Grade update ----
  const handleGradeChange = (studentId, field, value) => {
    setGrades((prev) => ({
      ...prev,
      [studentId]: { ...prev[studentId], [field]: value },
    }));
  };

  // ---- Save current student ----
  const saveCurrentStudent = useCallback(async () => {
    const student = students[currentIndex];
    if (!student) return;
    const sid = student.student_id || student.id;
    const g = grades[sid] || {};
    setSaving(true);
    try {
      const yearId = selectedItem?.academic_year_id || academicYear?.id;
    const toNum = (v) => (v !== '' && v !== null && v !== undefined ? Number(v) : undefined);
    const base = {
      student:            Number(sid),
      structured_subject: Number(selectedSubjectId),
      academic_year:      yearId,
      period:             selectedPeriodId ? Number(selectedPeriodId) : undefined,
    };
    /* Inclure uniquement les champs retournés par form_fields */
    const body = { ...base };
    formFields.forEach((f) => { body[f] = toNum(g[f]); });
      // Remove undefined fields
      Object.keys(body).forEach((k) => { if (body[k] === undefined) delete body[k]; });
      await saveBatchGrades(body);
      addToast(t('teacher.gradebookFormPage.toastSaved'), 'success');
    } catch (err) {
      addToast(err?.message || t('common.error'), 'error');
    } finally {
      setSaving(false);
    }
  }, [students, currentIndex, grades, formFields, selectedSubjectId, selectedPeriodId, selectedItem, academicYear, saveBatchGrades, addToast, t]);

  const handlePrev = () => {
    if (currentIndex > 0) setCurrentIndex((i) => i - 1);
  };

  const handleNext = async () => {
    await saveCurrentStudent();
    if (currentIndex < students.length - 1) {
      setCurrentIndex((i) => i + 1);
    } else {
      // Last student — loop back or go to list
      setCurrentIndex(0);
      addToast(t('teacher.gradebookFormPage.toastAllDone'), 'success');
    }
  };

  const handleSave = async () => {
    await saveCurrentStudent();
  };

  // ---- Current student ----
  const currentStudent = students[currentIndex];
  const currentStudentId = currentStudent ? (currentStudent.student_id || currentStudent.id) : null;
  const currentGrades = currentStudentId ? grades[currentStudentId] || {} : {};

  const progressPct = students.length > 0 ? Math.round(((currentIndex + 1) / students.length) * 100) : 0;

  const labelMap = useMemo(() => ({
    test_1: isUniversity ? t('teacher.gradebookFormPage.labelDevoir') : 'Test 1',
    test_2: 'Test 2',
    test_3: 'Test 3',
    exam:   isUniversity ? t('teacher.gradebookFormPage.labelComposition') : t('teacher.gradebookFormPage.labelExam'),
  }), [t, isUniversity]);

  // ---- Render ----
  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('teacher.gradebookFormPage.title')}</h1>
          <p className="page-header__sub">
            {isUniversity ? t('teacher.gradebookFormPage.subtitleUniv') : t('teacher.gradebookFormPage.subtitleSchool')}
          </p>
        </div>
      </header>

      {step === 1 && (
        <GlassCard style={{ maxWidth: 600 }}>
          <h2 style={{ marginBottom: '1.5rem', fontSize: '1.1rem' }}>{t('teacher.gradebookFormPage.step1Title')}</h2>
          <div className="form-grid" style={{ gap: '1rem' }}>
            <div className="field">
              <label>{t('teacher.gradebookFormPage.labelClass')} <span style={{ color: '#f04438' }}>*</span></label>
              <select value={selectedClassId} onChange={(e) => { setSelectedClassId(e.target.value); setSelectedSubjectId(''); setSelectedPeriodId(''); }} style={selectStyle}>
                <option value="">{t('teacher.gradebookFormPage.selectClass')}</option>
                {classOptions.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>{t('teacher.gradebookFormPage.labelSubject')} <span style={{ color: '#f04438' }}>*</span></label>
              <select value={selectedSubjectId} onChange={(e) => setSelectedSubjectId(e.target.value)} style={selectStyle} disabled={!selectedClassId}>
                <option value="">{t('teacher.gradebookFormPage.selectSubject')}</option>
                {subjectOptions.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>{t('teacher.gradebookFormPage.labelPeriod')}</label>
              <select value={selectedPeriodId} onChange={(e) => setSelectedPeriodId(e.target.value)} style={selectStyle}>
                <option value="">{t('teacher.gradebookFormPage.selectPeriod')}</option>
                {periodOptions.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-actions" style={{ marginTop: '1.5rem' }}>
            <button
              type="button"
              className="btn btn--primary"
              onClick={handleStart}
              disabled={loadingGradebook || !selectedClassId || !selectedSubjectId}
            >
              {loadingGradebook ? t('teacher.gradebookFormPage.btnStartLoading') : t('teacher.gradebookFormPage.btnStart')}
            </button>
          </div>
        </GlassCard>
      )}

      {step === 2 && (
        <div style={{ maxWidth: 640 }}>
          {/* Progress bar */}
          <div style={{ marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem', fontSize: '0.85rem', opacity: 0.7 }}>
              <span>{t('teacher.gradebookFormPage.progressLabel')}</span>
              <span>{currentIndex + 1}/{students.length} ({progressPct}%)</span>
            </div>
            <div style={{ height: 10, background: 'rgba(0,0,0,0.1)', borderRadius: 5, overflow: 'hidden' }}>
              <div
                style={{
                  width: `${progressPct}%`,
                  height: '100%',
                  background: '#465fff',
                  borderRadius: 5,
                  transition: 'width 0.3s',
                }}
              />
            </div>
          </div>

          {/* Student card */}
          {currentStudent ? (
            <GlassCard>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>
                  {t('teacher.gradebookFormPage.labelStudent')} {currentIndex + 1} / {students.length}
                </h2>
                <span className="status-pill status-pill--active">
                  {classOptions.find((c) => String(c.id) === String(selectedClassId))?.name || '—'}
                </span>
              </div>

              {/* Student info */}
              <div style={{ marginBottom: '1.5rem', padding: '1rem', background: 'rgba(70,95,255,0.05)', borderRadius: '0.75rem', borderInlineStart: '3px solid #465fff' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.9rem' }}>
                  <div>
                    <span style={{ opacity: 0.6 }}>{t('teacher.gradebookFormPage.labelName')}</span>
                    <strong>{currentStudent.student_name || currentStudent.full_name || '—'}</strong>
                  </div>
                  {isUniversity ? (
                    <div>
                      <span style={{ opacity: 0.6 }}>{t('teacher.gradebookFormPage.labelMatricule')}</span>
                      <strong>{currentStudent.matricule || currentStudent.registration_number || '—'}</strong>
                    </div>
                  ) : (
                    <div>
                      <span style={{ opacity: 0.6 }}>{t('teacher.gradebookFormPage.labelCallNumber')}</span>
                      <strong>{currentStudent.call_number ?? '—'}</strong>
                    </div>
                  )}
                  <div>
                    <span style={{ opacity: 0.6 }}>{t('teacher.gradebookFormPage.labelSubjectInfo')}</span>
                    <strong>{subjectOptions.find((s) => String(s.id) === String(selectedSubjectId))?.name || '—'}</strong>
                  </div>
                  <div>
                    <span style={{ opacity: 0.6 }}>{t('teacher.gradebookFormPage.labelPeriodInfo')}</span>
                    <strong>{periodOptions.find((p) => String(p.id) === String(selectedPeriodId))?.name || '—'}</strong>
                  </div>
                </div>
              </div>

              {/* Grade inputs — champs dynamiques depuis form_fields */}
              <div className="form-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: '1rem' }}>
                {formFields.map((field) => (
                  <GradeField
                    key={field}
                    label={labelMap[field] || field}
                    value={currentGrades[field] ?? ''}
                    disabled={!currentGrades.can_edit}
                    onChange={(v) => handleGradeChange(currentStudentId, field, v)}
                  />
                ))}
              </div>

              {/* Action buttons */}
              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.75rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={handlePrev}
                  disabled={currentIndex === 0 || saving}
                >
                  {t('teacher.gradebookFormPage.btnPrev')}
                </button>
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={handleSave}
                  disabled={saving}
                >
                  {saving ? t('teacher.gradebookFormPage.btnSaving') : t('teacher.gradebookFormPage.btnSave')}
                </button>
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={handleNext}
                  disabled={saving}
                  style={{ marginInlineStart: 'auto' }}
                >
                  {saving
                    ? t('teacher.gradebookFormPage.btnSaving')
                    : currentIndex === students.length - 1
                      ? t('teacher.gradebookFormPage.btnFinish')
                      : t('teacher.gradebookFormPage.btnNext')}
                </button>
              </div>
            </GlassCard>
          ) : (
            <GlassCard>
              <p style={{ opacity: 0.5 }}>{t('teacher.gradebookFormPage.noStudents')}</p>
            </GlassCard>
          )}

          <div style={{ marginTop: '1rem' }}>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setStep(1)}>
              {t('teacher.gradebookFormPage.btnChangeSelection')}
            </button>
            <button type="button" className="btn btn--ghost btn--sm" style={{ marginInlineStart: '0.5rem' }} onClick={() => navigate('/teacher/carnets')}>
              {t('teacher.gradebookFormPage.btnBackToList')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function GradeField({ label, value, disabled, onChange }) {
  return (
    <div className="field">
      <label style={{ fontSize: '0.85rem', opacity: disabled ? 0.5 : 1 }}>{label}/20</label>
      <input
        type="number"
        min={0}
        max={20}
        step={0.5}
        value={value === null || value === undefined ? '' : value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        style={{
          width: '100%',
          padding: '0.5rem 0.75rem',
          borderRadius: '0.5rem',
          border: `1px solid ${disabled ? 'rgba(0,0,0,0.08)' : 'rgba(70,95,255,0.4)'}`,
          background: disabled ? 'rgba(0,0,0,0.04)' : 'transparent',
          fontSize: '1rem',
          cursor: disabled ? 'not-allowed' : 'text',
          opacity: disabled ? 0.5 : 1,
        }}
        placeholder="—"
      />
    </div>
  );
}

const selectStyle = {
  width: '100%',
  padding: '0.5rem 0.75rem',
  borderRadius: '0.5rem',
  border: '1px solid rgba(0,0,0,0.15)',
  background: 'transparent',
  fontSize: '0.9rem',
};
