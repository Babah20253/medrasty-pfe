import React, { useEffect, useState } from 'react';
import { useManager } from '../../context/ManagerContext';
import GlassCard from '../../components/GlassCard';
import { apiGet } from '../../utils/api';
import { useLanguage } from '../../context/LanguageContext';

const API_BASE = (process.env.REACT_APP_API_URL || 'http://localhost:8000').replace(/\/$/, '');

function getToken() {
  return localStorage.getItem('medrasty_access') || '';
}

const SHEETS = ['byClass', 'bySubject', 'byTeacher', 'averages', 'compare'];

export default function DirectorStatsPage() {
  const { academicYear } = useManager();
  const { t } = useLanguage();

  const [academicYears, setAcademicYears] = useState([]);
  const [selectedYear, setSelectedYear]   = useState('');
  const [exporting, setExporting]         = useState(false);
  const [done, setDone]                   = useState(false);
  const [error, setError]                 = useState('');

  useEffect(() => {
    apiGet('/api/academics/academic-years/').then((data) => {
      const list = Array.isArray(data) ? data : (data?.results || []);
      setAcademicYears(list);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (academicYear?.id && !selectedYear) setSelectedYear(String(academicYear.id));
  }, [academicYear, selectedYear]);

  const handleExport = async () => {
    setExporting(true);
    setDone(false);
    setError('');
    try {
      const url = selectedYear
        ? `${API_BASE}/api/operations/director-stats/export-excel/?academic_year_id=${selectedYear}`
        : `${API_BASE}/api/operations/director-stats/export-excel/`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${getToken()}` } });
      if (!res.ok) throw new Error(t('ui.directorStats.errExport'));
      const blob = await res.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      const yearLabel = academicYears.find((y) => String(y.id) === selectedYear)?.name || selectedYear || 'global';
      a.download = `statistiques_${yearLabel}.xlsx`;
      a.click();
      URL.revokeObjectURL(a.href);
      setDone(true);
      setTimeout(() => setDone(false), 3000);
    } catch (e) {
      setError(e?.message || t('ui.directorStats.errExport'));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('ui.directorStats.title')}</h1>
          <p className="page-header__sub">{t('ui.directorStats.subtitle')}</p>
        </div>
      </header>

      <GlassCard style={{ maxWidth: 520 }}>
        <h2 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1.25rem' }}>
          {t('ui.directorStats.fileTitle')}
        </h2>

        {/* Contenu du fichier */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.5rem' }}>
          {SHEETS.map((s, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', padding: '0.6rem 0.85rem', borderRadius: 8, background: 'var(--bg-subtle, rgba(70,95,255,0.05))', border: '1px solid var(--border-color, rgba(0,0,0,0.07))' }}>
              <span style={{ width: 22, height: 22, borderRadius: '50%', background: '#465fff', color: '#fff', fontWeight: 700, fontSize: '0.72rem', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
                {i + 1}
              </span>
              <div>
                <p style={{ margin: 0, fontWeight: 600, fontSize: '0.875rem' }}>{t(`ui.directorStats.sheet_${s}`)}</p>
                <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-muted)' }}>{t(`ui.directorStats.sheetDesc_${s}`)}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Filtre année */}
        {academicYears.length > 0 && (
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.4rem', color: 'var(--text-secondary)' }}>
              {t('ui.directorStats.yearLabel')}
            </label>
            <select
              className="search-input"
              style={{ width: '100%' }}
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
            >
              <option value="">{t('ui.directorStats.allYears')}</option>
              {academicYears.map((y) => (
                <option key={y.id} value={y.id}>{y.name || y.label || t('ui.fallback.year', { id: y.id })}</option>
              ))}
            </select>
          </div>
        )}

        {error && (
          <p style={{ color: '#f04438', fontSize: '0.85rem', marginBottom: '1rem' }}>⚠️ {error}</p>
        )}

        {done && (
          <p style={{ color: '#12b76a', fontSize: '0.85rem', marginBottom: '1rem' }}>✅ {t('ui.directorStats.done')}</p>
        )}

        <button
          type="button"
          className="btn btn--primary"
          onClick={handleExport}
          disabled={exporting}
          style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '0.75rem' }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
          {exporting ? t('ui.directorStats.generating') : t('ui.directorStats.download')}
        </button>
      </GlassCard>
    </div>
  );
}
