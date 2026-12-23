import React, { useEffect, useState } from 'react';
import { getStatistics } from '../api/schools';
import { apiGet } from '../utils/api';
import { useLanguage } from '../context/LanguageContext';
import DashboardKPICards from '../components/dashboard/DashboardKPICards';
import DashboardTopInstitutions from '../components/dashboard/DashboardTopInstitutions';
import ImportModal from '../components/ImportModal';

const ImportIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="7 10 12 15 17 10"/>
    <line x1="12" y1="15" x2="12" y2="3"/>
  </svg>
);

const IMPORT_TYPES = [
  { key: 'students',            labelKey: 'import.btnStudents'       },
  { key: 'classes',             labelKey: 'import.btnClasses'        },
  { key: 'school_subjects',     labelKey: 'import.btnSchoolSubjects' },
  { key: 'university_subjects', labelKey: 'import.btnUnivSubjects'   },
];

export default function DashboardPage() {
  const { t } = useLanguage();
  const [statistics, setStatistics] = useState(null);
  const [schools, setSchools]       = useState([]);
  const [selectedSchool, setSelectedSchool] = useState('');
  const [importType, setImportType] = useState(null);

  // Recharge les stats (compteurs + top 10) après une action sur une institution
  const refreshStatistics = () => getStatistics().then(setStatistics).catch(() => {});

  useEffect(() => {
    getStatistics().then(setStatistics).catch(() => {});
    apiGet('/api/schools/').then((data) => {
      const list = Array.isArray(data) ? data : (data?.results ?? []);
      setSchools(list);
    }).catch(() => {});
  }, []);

  return (
    <div className="page dashboard-page">

      {/* ── Import section ── */}
      <div className="glass-card" style={{ marginBottom: '1.5rem', padding: '1rem 1.25rem' }}>
        <p style={{ margin: '0 0 0.75rem', fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          {t('import.sectionTitle')}
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          {/* School selector */}
          <select
            value={selectedSchool}
            onChange={(e) => setSelectedSchool(e.target.value)}
            style={{ padding: '0.35rem 0.65rem', borderRadius: 8, border: '1px solid rgba(0,0,0,0.15)', background: 'var(--surface,#fff)', color: selectedSchool ? 'var(--text-primary)' : 'var(--text-muted)', fontSize: '0.85rem', minWidth: 200 }}
          >
            <option value="">{t('import.selectSchool')}</option>
            {schools.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>

          {/* Import buttons */}
          {IMPORT_TYPES.map(({ key, labelKey }) => (
            <button
              key={key}
              type="button"
              className="btn btn--ghost btn--sm"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', opacity: selectedSchool ? 1 : 0.45, cursor: selectedSchool ? 'pointer' : 'not-allowed' }}
              disabled={!selectedSchool}
              title={!selectedSchool ? t('import.schoolRequired') : undefined}
              onClick={() => setImportType(key)}
            >
              <ImportIcon /> {t(labelKey)}
            </button>
          ))}
        </div>
        {!selectedSchool && (
          <p style={{ margin: '0.5rem 0 0', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {t('import.schoolRequired')}
          </p>
        )}
      </div>

      <DashboardKPICards statistics={statistics} />
      <div className="dashboard-section">
        <DashboardTopInstitutions statistics={statistics} onChanged={refreshStatistics} />
      </div>

      {importType && selectedSchool && (
        <ImportModal
          importType={importType}
          schoolId={selectedSchool}
          onClose={() => setImportType(null)}
        />
      )}
    </div>
  );
}
