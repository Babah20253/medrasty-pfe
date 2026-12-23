import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTeacher } from '../../context/TeacherContext';
import { useLanguage } from '../../context/LanguageContext';
import { apiGet } from '../../utils/api';
import GlassCard from '../../components/GlassCard';

export default function TeacherGradebookPage() {
  const { school, formOptions, academicYear, fetchGradebook, saveBatchGrades, loading } = useTeacher();
  const { t } = useLanguage();

  const [search, setSearch] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [selectedPeriodId, setSelectedPeriodId] = useState('');
  const [gradebookRows, setGradebookRows] = useState([]);
  const [loadingGradebook, setLoadingGradebook] = useState(false);
  const [detectedSchoolType, setDetectedSchoolType] = useState(null);
  const [editModal, setEditModal] = useState(null);

  const isUniversity = (detectedSchoolType ?? school?.type) === 'university';

  // Classes uniques depuis teacher-form-options
  const classOptions = useMemo(() => {
    const map = {};
    formOptions.forEach((o) => {
      if (o.class_id && !map[o.class_id])
        map[o.class_id] = { id: o.class_id, name: o.class_name };
    });
    return Object.values(map);
  }, [formOptions]);

  // Matières pour la classe sélectionnée
  const subjectOptions = useMemo(() => {
    return formOptions
      .filter((o) => !selectedClassId || String(o.class_id) === String(selectedClassId))
      .map((o) => ({ id: o.subject_id, name: o.subject_name }))
      .filter((v, i, arr) => arr.findIndex((x) => x.id === v.id) === i);
  }, [formOptions, selectedClassId]);

  // Périodes pour la classe + matière sélectionnées
  const periodOptions = useMemo(() => {
    const item = formOptions.find(
      (o) => String(o.class_id) === String(selectedClassId) && String(o.subject_id) === String(selectedSubjectId)
    );
    return item?.periods || [];
  }, [formOptions, selectedClassId, selectedSubjectId]);

  const selectedPeriodName = useMemo(
    () => periodOptions.find((p) => String(p.id) === String(selectedPeriodId))?.name || '',
    [periodOptions, selectedPeriodId]
  );

  const hasTest2 = !isUniversity;
  const hasTest3 = !isUniversity;

  const loadGradebook = useCallback(async () => {
    if (!selectedClassId || !selectedSubjectId) return;
    setLoadingGradebook(true);
    try {
      const response = await fetchGradebook(selectedClassId, selectedSubjectId, selectedPeriodId || undefined, academicYear?.id);
      const rows = Array.isArray(response?.rows) ? response.rows : (Array.isArray(response) ? response : []);
      const sorted = [...rows].sort((a, b) => (a.call_number ?? 9999) - (b.call_number ?? 9999));
      setGradebookRows(sorted);
      if (response?.school_type) setDetectedSchoolType(response.school_type);
    } catch {
      setGradebookRows([]);
    } finally {
      setLoadingGradebook(false);
    }
  }, [selectedClassId, selectedSubjectId, selectedPeriodId, academicYear, fetchGradebook]);

  useEffect(() => {
    if (selectedClassId && selectedSubjectId) {
      loadGradebook();
    } else {
      setGradebookRows([]);
    }
  }, [selectedClassId, selectedSubjectId, selectedPeriodId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-reset subject when class changes
  useEffect(() => {
    setSelectedSubjectId('');
  }, [selectedClassId]);

  const filteredRows = useMemo(() => {
    if (!search.trim()) return gradebookRows;
    const q = search.toLowerCase();
    return gradebookRows.filter((row) => {
      const name = (row.student_name || row.full_name || '').toLowerCase();
      const mat = (row.matricule || row.registration_number || '').toLowerCase();
      return name.includes(q) || mat.includes(q);
    });
  }, [gradebookRows, search]);

  // ── Edit modal ────────────────────────────────────────────────────────────

  const openEditModal = async (row) => {
    setEditModal({ student: row, grades: { test_1: '', test_2: '', test_3: '', exam: '' }, loading: true, saving: false, error: null });

    const params = new URLSearchParams();
    params.set('student_id', String(row.student_id));
    if (selectedSubjectId) params.set('structured_subject_id', String(selectedSubjectId));
    if (selectedPeriodId) params.set('period_id', String(selectedPeriodId));
    if (academicYear?.id) params.set('academic_year_id', String(academicYear.id));

    const raw = await apiGet(`/api/operations/grades/?${params}`).catch(() => []);
    const list = Array.isArray(raw) ? raw : (raw?.results || []);

    const grades = { test_1: '', test_2: '', test_3: '', exam: '' };
    list.forEach((g) => {
      if (g.type === 'test' && g.test_number === 1) grades.test_1 = g.value ?? '';
      else if (g.type === 'test' && g.test_number === 2) grades.test_2 = g.value ?? '';
      else if (g.type === 'test' && g.test_number === 3) grades.test_3 = g.value ?? '';
      else if (g.type === 'exam') grades.exam = g.value ?? '';
    });

    setEditModal((m) => ({ ...m, grades, loading: false }));
  };

  const saveEditModal = async () => {
    if (!editModal || !selectedPeriodId) return;
    setEditModal((m) => ({ ...m, saving: true, error: null }));
    try {
      const body = {
        student: editModal.student.student_id,
        structured_subject: Number(selectedSubjectId),
        academic_year: academicYear?.id,
        period: Number(selectedPeriodId),
      };
      if (editModal.grades.test_1 !== '') body.test_1 = parseFloat(editModal.grades.test_1);
      if (editModal.grades.exam !== '') body.exam = parseFloat(editModal.grades.exam);
      if (!isUniversity) {
        if (editModal.grades.test_2 !== '') body.test_2 = parseFloat(editModal.grades.test_2);
        if (editModal.grades.test_3 !== '') body.test_3 = parseFloat(editModal.grades.test_3);
      }
      await saveBatchGrades(body);
      setEditModal(null);
      loadGradebook();
    } catch (err) {
      setEditModal((m) => ({ ...m, saving: false, error: err?.message || t('ui.specFlow.errSave') }));
    }
  };

  const setGradeField = (field, value) => {
    setEditModal((m) => ({ ...m, grades: { ...m.grades, [field]: value } }));
  };

  // ─────────────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="page">
        <header className="page-header"><h1>{t('teacher.gradebookPage.title')}</h1></header>
        <p style={{ padding: '2rem', opacity: 0.6 }}>{t('teacher.gradebookPage.loading')}</p>
      </div>
    );
  }

  const getVal = (row, key) => {
    const v = row.values?.[key] ?? row[key];
    return v !== null && v !== undefined ? v : '—';
  };

  return (
    <div className="page">
      <header className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1>{t('teacher.gradebookPage.title')}</h1>
          <p className="page-header__sub">{t('teacher.gradebookPage.subtitle')}</p>
        </div>
        <Link to="/teacher/carnets/creer" className="btn btn--primary">
          {t('teacher.gradebookPage.btnEnterGrades')}
        </Link>
      </header>

      {/* Filters */}
      <GlassCard style={{ marginBottom: '1.25rem' }}>
        <div className="form-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
          <div className="field">
            <label>{t('teacher.gradebookPage.filterSearch')}</label>
            <input
              className="search-input"
              type="text"
              placeholder={isUniversity ? t('teacher.gradebookPage.filterSearchPlaceholderUniv') : t('teacher.gradebookPage.filterSearchPlaceholderSchool')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="field">
            <label>{t('teacher.gradebookPage.filterClass')}</label>
            <select value={selectedClassId} onChange={(e) => setSelectedClassId(e.target.value)} style={selectStyle}>
              <option value="">{t('teacher.gradebookPage.filterAllClasses')}</option>
              {classOptions.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>{t('teacher.gradebookPage.filterSubject')}</label>
            <select value={selectedSubjectId} onChange={(e) => setSelectedSubjectId(e.target.value)} style={selectStyle} disabled={!selectedClassId}>
              <option value="">{t('teacher.gradebookPage.filterAllSubjects')}</option>
              {subjectOptions.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>{t('teacher.gradebookPage.filterPeriod')}</label>
            <select value={selectedPeriodId} onChange={(e) => setSelectedPeriodId(e.target.value)} style={selectStyle}>
              <option value="">{t('teacher.gradebookPage.filterAllPeriods')}</option>
              {periodOptions.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
        </div>
      </GlassCard>

      {/* Table */}
      <GlassCard>
        {loadingGradebook ? (
          <p style={{ padding: '1rem', opacity: 0.6 }}>{t('teacher.gradebookPage.loadingGradebook')}</p>
        ) : !selectedClassId || !selectedSubjectId ? (
          <p style={{ padding: '1rem', opacity: 0.5 }}>{t('teacher.gradebookPage.selectClassAndSubject')}</p>
        ) : filteredRows.length === 0 ? (
          <p style={{ padding: '1rem', opacity: 0.5 }}>{t('teacher.gradebookPage.noData')}</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid rgba(0,0,0,0.08)' }}>
                  {isUniversity ? (
                    <>
                      <th style={thStyle}>{t('teacher.gradebookPage.colMatricule')}</th>
                      <th style={thStyle}>{t('teacher.gradebookPage.colStudent')}</th>
                      <th style={thStyle}>{t('teacher.gradebookPage.colClass')}</th>
                      {selectedPeriodName && <th style={thStyle}>{t('teacher.gradebookPage.colPeriod')}</th>}
                      <th style={thStyle}>{t('teacher.gradebookFormPage.labelDevoir')}</th>
                      <th style={thStyle}>{t('teacher.gradebookFormPage.labelComposition')}</th>
                    </>
                  ) : (
                    <>
                      <th style={thStyle}>{t('teacher.gradebookPage.colCallNumber')}</th>
                      <th style={thStyle}>{t('teacher.gradebookPage.colStudentSchool')}</th>
                      <th style={thStyle}>{t('teacher.gradebookPage.colClass')}</th>
                      {selectedPeriodName && <th style={thStyle}>{t('teacher.gradebookPage.colPeriod')}</th>}
                      <th style={thStyle}>Test 1</th>
                      {hasTest2 && <th style={thStyle}>Test 2</th>}
                      {hasTest3 && <th style={thStyle}>Test 3</th>}
                      <th style={thStyle}>{t('teacher.gradebookPage.colExam')}</th>
                    </>
                  )}
                  <th style={thStyle}>{t('teacher.gradebookPage.colActions')}</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((row, idx) => (
                  <tr key={row.student_id || row.id || idx} style={{ borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
                    {isUniversity ? (
                      <>
                        <td style={tdStyle}>{row.registration_number || '—'}</td>
                        <td style={tdStyle}><StudentCell name={row.full_name} photo={row.profile_photo} /></td>
                        <td style={tdStyle}>{row.class_name || '—'}</td>
                        {selectedPeriodName && <td style={tdStyle}>{selectedPeriodName}</td>}
                        <td style={tdStyle}>{getVal(row, 'test_1')}</td>
                        <td style={tdStyle}>{getVal(row, 'exam')}</td>
                      </>
                    ) : (
                      <>
                        <td style={tdStyle}>{row.call_number ?? '—'}</td>
                        <td style={tdStyle}><StudentCell name={row.student_name || row.full_name} photo={row.profile_photo} /></td>
                        <td style={tdStyle}>{row.class_name || '—'}</td>
                        {selectedPeriodName && <td style={tdStyle}>{selectedPeriodName}</td>}
                        <td style={tdStyle}>{getVal(row, 'test_1')}</td>
                        {hasTest2 && <td style={tdStyle}>{getVal(row, 'test_2')}</td>}
                        {hasTest3 && <td style={tdStyle}>{getVal(row, 'test_3')}</td>}
                        <td style={tdStyle}>{getVal(row, 'exam')}</td>
                      </>
                    )}
                    <td style={tdStyle}>
                      <button
                        className="btn btn--sm btn--ghost"
                        onClick={() => openEditModal(row)}
                        disabled={!selectedPeriodId}
                        title={!selectedPeriodId ? t('ui.gradebook.selectPeriodToEdit') : ''}
                      >
                        {t('teacher.gradebookPage.btnEdit')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>

      {/* Edit modal */}
      {editModal && (
        <div style={overlayStyle} onClick={(e) => { if (e.target === e.currentTarget && !editModal.saving) setEditModal(null); }}>
          <div style={modalStyle}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <StudentCell name={editModal.student.full_name} photo={editModal.student.profile_photo} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: '1rem' }}>{editModal.student.full_name}</div>
                <div style={{ fontSize: '0.82rem', opacity: 0.6 }}>
                  {isUniversity ? editModal.student.registration_number : `N° ${editModal.student.call_number ?? '—'}`}
                  {selectedPeriodName && <span style={{ marginInlineStart: '0.75rem' }}>· {selectedPeriodName}</span>}
                </div>
              </div>
              <button onClick={() => !editModal.saving && setEditModal(null)} style={closeBtnStyle}>✕</button>
            </div>

            {editModal.loading ? (
              <p style={{ textAlign: 'center', padding: '1.5rem 0', opacity: 0.6 }}>{t('common.loadingShort')}</p>
            ) : (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: isUniversity ? '1fr 1fr' : '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                  {/* Test 1 / Devoir */}
                  <div className="field">
                    <label style={fieldLabelStyle}>
                      {isUniversity ? t('teacher.gradebookFormPage.labelDevoir') : 'Test 1'}
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="20"
                      step="0.25"
                      placeholder="— /20"
                      value={editModal.grades.test_1}
                      onChange={(e) => setGradeField('test_1', e.target.value)}
                      style={inputStyle}
                    />
                  </div>

                  {/* Test 2 (école seulement) */}
                  {!isUniversity && (
                    <div className="field">
                      <label style={fieldLabelStyle}>Test 2</label>
                      <input
                        type="number"
                        min="0"
                        max="20"
                        step="0.25"
                        placeholder="— /20"
                        value={editModal.grades.test_2}
                        onChange={(e) => setGradeField('test_2', e.target.value)}
                        style={inputStyle}
                      />
                    </div>
                  )}

                  {/* Test 3 (école seulement) */}
                  {!isUniversity && (
                    <div className="field">
                      <label style={fieldLabelStyle}>Test 3</label>
                      <input
                        type="number"
                        min="0"
                        max="20"
                        step="0.25"
                        placeholder="— /20"
                        value={editModal.grades.test_3}
                        onChange={(e) => setGradeField('test_3', e.target.value)}
                        style={inputStyle}
                      />
                    </div>
                  )}

                  {/* Exam / Composition */}
                  <div className="field">
                    <label style={fieldLabelStyle}>
                      {isUniversity ? t('teacher.gradebookFormPage.labelComposition') : t('teacher.gradebookPage.colExam')}
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="20"
                      step="0.25"
                      placeholder="— /20"
                      value={editModal.grades.exam}
                      onChange={(e) => setGradeField('exam', e.target.value)}
                      style={inputStyle}
                    />
                  </div>
                </div>

                {editModal.error && (
                  <p style={{ color: '#e53e3e', fontSize: '0.85rem', marginBottom: '0.75rem' }}>{editModal.error}</p>
                )}

                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                  <button
                    className="btn btn--ghost"
                    onClick={() => setEditModal(null)}
                    disabled={editModal.saving}
                  >
                    Annuler
                  </button>
                  <button
                    className="btn btn--primary"
                    onClick={saveEditModal}
                    disabled={editModal.saving}
                  >
                    {editModal.saving ? 'Enregistrement…' : t('teacher.gradebookFormPage.btnSave')}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const thStyle = {
  padding: '0.75rem 1rem',
  textAlign: 'start',
  fontWeight: 600,
  fontSize: '0.82rem',
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
  opacity: 0.7,
};

const tdStyle = {
  padding: '0.75rem 1rem',
  verticalAlign: 'middle',
};

const selectStyle = {
  width: '100%',
  padding: '0.5rem 0.75rem',
  borderRadius: '0.5rem',
  border: '1px solid rgba(0,0,0,0.15)',
  background: 'transparent',
  fontSize: '0.9rem',
};

const overlayStyle = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(0,0,0,0.45)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 1000,
  padding: '1rem',
};

const modalStyle = {
  background: 'var(--card-bg, #fff)',
  borderRadius: '1rem',
  padding: '1.5rem',
  width: '100%',
  maxWidth: '480px',
  boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
};

const closeBtnStyle = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  fontSize: '1.1rem',
  opacity: 0.5,
  padding: '0.25rem',
  lineHeight: 1,
};

const fieldLabelStyle = {
  display: 'block',
  fontSize: '0.82rem',
  fontWeight: 600,
  marginBottom: '0.35rem',
  opacity: 0.75,
};

const inputStyle = {
  width: '100%',
  padding: '0.55rem 0.75rem',
  borderRadius: '0.5rem',
  border: '1px solid rgba(0,0,0,0.15)',
  background: 'transparent',
  fontSize: '0.95rem',
  boxSizing: 'border-box',
};

function StudentCell({ name, photo }) {
  const initials = (name || '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
      {photo ? (
        <img
          src={photo}
          alt={name}
          style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover', flexShrink: 0, border: '1.5px solid var(--border-color, rgba(0,0,0,0.1))' }}
        />
      ) : (
        <div style={{
          width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
          background: 'linear-gradient(135deg, #465fff, #7c3aed)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: '#fff', fontWeight: 700, fontSize: '0.7rem',
        }}>
          {initials}
        </div>
      )}
      <strong style={{ fontSize: '0.9rem' }}>{name || '—'}</strong>
    </div>
  );
}
