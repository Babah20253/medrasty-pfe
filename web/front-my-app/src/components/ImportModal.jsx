import React, { useRef, useState } from 'react';
import { apiFetch } from '../utils/api';
import { useLanguage } from '../context/LanguageContext';

const TYPE_TITLE_KEY = {
  students:             'import.modalTitleStudents',
  classes:              'import.modalTitleClasses',
  school_subjects:      'import.modalTitleSchoolSubjects',
  university_subjects:  'import.modalTitleUnivSubjects',
};

const STEPS = ['upload', 'mapping', 'result'];

export default function ImportModal({ importType, schoolId, onClose }) {
  const { t } = useLanguage();
  const fileRef = useRef(null);

  const [step, setStep]             = useState('upload');
  const [file, setFile]             = useState(null);
  const [previewData, setPreviewData] = useState(null);
  const [mapping, setMapping]       = useState({});
  const [result, setResult]         = useState(null);
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState('');
  const [missingFields, setMissingFields] = useState([]);

  const title = t(TYPE_TITLE_KEY[importType] || 'import.modalTitleStudents');

  /* ── helpers ── */
  function handleFileChange(e) {
    const f = e.target.files[0];
    if (f) { setFile(f); setError(''); }
  }

  function validateMapping() {
    if (!previewData) return [];
    const mapped = Object.values(mapping).filter(Boolean);
    return (previewData.available_fields || [])
      .filter((f) => f.required && !mapped.includes(f.key))
      .map((f) => f.label);
  }

  /* ── step 1 → preview ── */
  async function handlePreview() {
    if (!file) { setError(t('import.noFile')); return; }
    setLoading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('import_type', importType);
      if (schoolId) fd.append('school_id', schoolId);
      const data = await apiFetch('/api/imports/preview/', { method: 'POST', body: fd });
      setPreviewData(data);
      setMapping(data.suggested_mapping || {});
      setStep('mapping');
    } catch (e) {
      setError(e.message || t('common.error'));
    } finally {
      setLoading(false);
    }
  }

  /* ── step 2 → execute ── */
  async function handleExecute() {
    const missing = validateMapping();
    if (missing.length > 0) { setMissingFields(missing); return; }
    setMissingFields([]);
    setLoading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('import_type', importType);
      fd.append('mapping', JSON.stringify(mapping));
      if (schoolId) fd.append('school_id', schoolId);
      const data = await apiFetch('/api/imports/execute/', { method: 'POST', body: fd });
      setResult(data);
      setStep('result');
    } catch (e) {
      setError(e.message || t('common.error'));
    } finally {
      setLoading(false);
    }
  }

  function handleMappingChange(col, val) {
    setMapping((prev) => ({ ...prev, [col]: val || null }));
    setMissingFields([]);
  }

  function goBack() {
    setStep('upload');
    setError('');
    setMissingFields([]);
  }

  /* ── step indicators ── */
  const stepLabels = [t('import.step1'), t('import.step2'), t('import.step3')];

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="modal-box" style={{ maxWidth: 620 }}>

        {/* ── Header ── */}
        <div className="modal-box__header">
          <span style={{ fontWeight: 700, fontSize: '1rem' }}>{title}</span>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.4rem', color: 'var(--text-muted)', lineHeight: 1, padding: 0 }}
          >
            ×
          </button>
        </div>

        {/* ── Steps bar ── */}
        <div style={{ display: 'flex', borderBottom: '1px solid rgba(0,0,0,0.08)' }}>
          {STEPS.map((s, i) => (
            <div
              key={s}
              style={{
                flex: 1, textAlign: 'center', padding: '0.5rem 0',
                fontSize: '0.75rem', fontWeight: step === s ? 700 : 400,
                color: step === s ? 'var(--color-primary,#465fff)' : 'var(--text-muted)',
                borderBottom: step === s ? '2px solid var(--color-primary,#465fff)' : '2px solid transparent',
              }}
            >
              {i + 1}. {stepLabels[i]}
            </div>
          ))}
        </div>

        {/* ── Body ── */}
        <div className="modal-box__body" style={{ maxHeight: '60vh', overflowY: 'auto' }}>

          {/* STEP 1 — Upload */}
          {step === 'upload' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {importType === 'university_subjects' && (
                <div style={{ padding: '0.65rem 0.85rem', borderRadius: 8, background: 'rgba(251,101,20,0.07)', border: '1px solid rgba(251,101,20,0.25)', fontSize: '0.83rem', color: '#fb6514', fontWeight: 500 }}>
                  ⚠️ {t('import.univSubjectsWarning')}
                </div>
              )}
              <div
                role="button"
                tabIndex={0}
                onClick={() => fileRef.current?.click()}
                onKeyDown={(e) => e.key === 'Enter' && fileRef.current?.click()}
                style={{
                  border: '2px dashed rgba(70,95,255,0.3)', borderRadius: 10,
                  padding: '2rem', textAlign: 'center', cursor: 'pointer',
                  background: 'rgba(70,95,255,0.03)', transition: 'border-color 0.15s',
                }}
              >
                <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#465fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: '0.5rem' }}>
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                  <polyline points="17 8 12 3 7 8"/>
                  <line x1="12" y1="3" x2="12" y2="15"/>
                </svg>
                <p style={{ margin: '0 0 0.25rem', fontWeight: 600, fontSize: '0.9rem' }}>
                  {t('import.selectFile')}
                </p>
                <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {t('import.dropHint')}
                </p>
                {file && (
                  <p style={{ margin: '0.6rem 0 0', fontSize: '0.82rem', color: '#465fff', fontWeight: 600 }}>
                    ✓ {file.name}
                  </p>
                )}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />
              {error && <p style={{ color: '#f04438', fontSize: '0.82rem', margin: 0 }}>{error}</p>}
            </div>
          )}

          {/* STEP 2 — Mapping */}
          {step === 'mapping' && previewData && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                <strong>{previewData.total_rows}</strong> {t('import.totalRows')}
              </p>

              {missingFields.length > 0 && (
                <div style={{ padding: '0.6rem 0.85rem', borderRadius: 8, background: 'rgba(240,68,56,0.06)', border: '1px solid rgba(240,68,56,0.2)', fontSize: '0.82rem', color: '#f04438' }}>
                  <strong>{t('import.missingFields')}</strong> {missingFields.join(', ')}
                </div>
              )}

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'start', padding: '0.4rem 0.75rem', borderBottom: '1px solid rgba(0,0,0,0.1)', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>
                        {t('import.fileColHeader')}
                      </th>
                      <th style={{ textAlign: 'start', padding: '0.4rem 0.75rem', borderBottom: '1px solid rgba(0,0,0,0.1)', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>
                        {t('import.fieldColHeader')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {(previewData.columns || []).map((col) => {
                      const currentVal = mapping[col] || '';
                      const isMissing = missingFields.some((mf) => {
                        const field = (previewData.available_fields || []).find((f) => f.label === mf);
                        return field && field.key === currentVal;
                      });
                      return (
                        <tr key={col}>
                          <td style={{ padding: '0.4rem 0.75rem', borderBottom: '1px solid rgba(0,0,0,0.06)', fontFamily: 'monospace', fontSize: '0.82rem', whiteSpace: 'nowrap' }}>
                            {col}
                          </td>
                          <td style={{ padding: '0.4rem 0.75rem', borderBottom: '1px solid rgba(0,0,0,0.06)' }}>
                            <select
                              value={currentVal}
                              onChange={(e) => handleMappingChange(col, e.target.value)}
                              style={{
                                width: '100%', padding: '0.3rem 0.5rem', borderRadius: 6,
                                border: `1px solid ${isMissing ? '#f04438' : 'rgba(0,0,0,0.15)'}`,
                                background: 'var(--surface,#fff)', color: 'var(--text-primary)', fontSize: '0.83rem',
                              }}
                            >
                              <option value="">{t('import.ignoreOption')}</option>
                              {(previewData.available_fields || []).map((field) => (
                                <option key={field.key} value={field.key}>
                                  {field.label}{field.required ? ' *' : ''}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <p style={{ margin: 0, fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                * {t('import.required')}
              </p>

              {error && <p style={{ color: '#f04438', fontSize: '0.82rem', margin: 0 }}>{error}</p>}
            </div>
          )}

          {/* STEP 3 — Result */}
          {step === 'result' && result && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.92rem' }}>
                  <span>✅</span>
                  <strong style={{ color: '#12b76a' }}>{result.created}</strong>
                  <span>{t('import.resultCreated')}</span>
                </div>
                {(result.updated ?? 0) > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.92rem' }}>
                    <span>🔄</span>
                    <strong style={{ color: '#465fff' }}>{result.updated}</strong>
                    <span>{t('import.resultUpdated')}</span>
                  </div>
                )}
                {(result.skipped ?? 0) > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.92rem' }}>
                    <span>⏭️</span>
                    <strong>{result.skipped}</strong>
                    <span>{t('import.resultSkipped')}</span>
                  </div>
                )}
                {(result.errors || []).length > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.92rem' }}>
                    <span>❌</span>
                    <strong style={{ color: '#f04438' }}>{result.errors.length}</strong>
                    <span>{t('import.resultErrors')}</span>
                  </div>
                )}
              </div>

              {(result.errors || []).length > 0 && (
                <div style={{ background: 'rgba(240,68,56,0.04)', border: '1px solid rgba(240,68,56,0.15)', borderRadius: 8, padding: '0.75rem 1rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  {result.errors.map((err, i) => (
                    <p key={i} style={{ margin: 0, fontSize: '0.8rem', color: '#f04438' }}>
                      <strong>{t('import.resultRow')} {err.row}</strong>
                      {err.data ? ` — ${err.data}` : ''} : {err.reason}
                    </p>
                  ))}
                </div>
              )}

              {(result.errors || []).length === 0 && (
                <p style={{ margin: 0, fontSize: '0.88rem', color: '#12b76a', fontWeight: 600 }}>
                  {t('import.noErrors')}
                </p>
              )}

              {(result.ignored_columns || []).length > 0 && (
                <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  {t('import.resultIgnoredCols')} : {result.ignored_columns.join(', ')}
                </p>
              )}
            </div>
          )}
        </div>

        {/* ── Footer ── */}
        <div className="modal-box__footer">
          {step === 'upload' && (
            <>
              <button type="button" className="btn btn--ghost btn--sm" onClick={onClose}>
                {t('import.closeBtn')}
              </button>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={handlePreview}
                disabled={loading || !file}
              >
                {loading ? t('import.previewing') : t('import.previewBtn')}
              </button>
            </>
          )}
          {step === 'mapping' && (
            <>
              <button type="button" className="btn btn--ghost btn--sm" onClick={goBack}>
                {t('import.backBtn')}
              </button>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={handleExecute}
                disabled={loading}
              >
                {loading ? t('import.executing') : t('import.executeBtn')}
              </button>
            </>
          )}
          {step === 'result' && (
            <button type="button" className="btn btn--primary btn--sm" onClick={onClose}>
              {t('import.closeBtn')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
