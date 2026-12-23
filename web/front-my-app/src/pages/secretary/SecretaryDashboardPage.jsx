import React, { useState } from 'react';
import { useSecretary } from '../../context/SecretaryContext';
import { useLanguage } from '../../context/LanguageContext';
import { getStoredSecretaryScope } from '../../utils/api';
import SecretarySpecializedDashboard from './SecretarySpecializedDashboard';
import ImportModal from '../../components/ImportModal';

const Icon = ({ children, size = 22, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
);

const IconStudents  = (p) => <Icon {...p}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></Icon>;
const IconClasses   = (p) => <Icon {...p}><path d="M2 20h20M4 20V10M20 20V10"/><path d="M12 2 2 8h20L12 2z"/><rect x="8" y="14" width="3" height="6"/><rect x="13" y="14" width="3" height="6"/></Icon>;
const IconTeacher   = (p) => <Icon {...p}><circle cx="12" cy="8" r="4"/><path d="M6 20v-2a6 6 0 0 1 12 0v2"/><path d="M2 12h3M19 12h3"/></Icon>;
const IconSupervisor= (p) => <Icon {...p}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></Icon>;
const IconParents   = (p) => <Icon {...p}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></Icon>;
const IconDept      = (p) => <Icon {...p}><path d="M3 21h18M3 7l9-4 9 4M4 7v14M20 7v14M9 21V11h6v10"/></Icon>;
const IconSpecialty = (p) => <Icon {...p}><path d="M22 10v6M12 2 2 7l10 5 10-5-10-5z"/><path d="M6 9.5v5a6 6 0 0 0 12 0v-5"/></Icon>;

const PALETTES = [
  { bg: 'rgba(70,95,255,0.12)',   stroke: '#465fff' },
  { bg: 'rgba(18,183,106,0.12)', stroke: '#12b76a' },
  { bg: 'rgba(251,101,20,0.12)', stroke: '#fb6514' },
  { bg: 'rgba(117,146,255,0.12)',stroke: '#7592ff' },
  { bg: 'rgba(248,193,54,0.12)', stroke: '#f8c136' },
  { bg: 'rgba(240,68,56,0.12)',  stroke: '#f04438' },
];

function KpiCard({ IconComponent, label, value, palette, loading }) {
  const safeValue = loading ? '…' : (typeof value === 'object' ? '—' : value);
  return (
    <div className="kpi-card glass-card" style={{ padding: '1.75rem', gap: '1.25rem' }}>
      <div className="kpi-card__top">
        <div className="kpi-card__icon-wrap" style={{ background: palette.bg, width: 56, height: 56, borderRadius: '0.75rem' }}>
          <IconComponent size={28} color={palette.stroke} />
        </div>
      </div>
      <div className="kpi-card__body" style={{ gap: '0.4rem' }}>
        <span className="kpi-card__label" style={{ fontSize: '0.92rem' }}>{label}</span>
        <strong className="kpi-card__value" style={{ fontSize: '2.25rem' }}>{safeValue}</strong>
      </div>
    </div>
  );
}

export default function SecretaryDashboardPage() {
  const { t } = useLanguage();
  const { school, students, parents, teachers, supervisors, sections, formOptions, secretaryStats, loading } = useSecretary();
  const [importType, setImportType] = useState(null);

  const secretaryScope = getStoredSecretaryScope();
  if (secretaryScope && !secretaryScope.is_general) {
    return <SecretarySpecializedDashboard scope={secretaryScope} />;
  }

  const isUniversity = school?.type === 'university';
  const s = secretaryStats;

  const ecoleCards = [
    { IconComponent: IconStudents,   label: t('secretary.dashboard.kpi.studentsEnrolled'),    value: s?.total_students    ?? students.length,    palette: PALETTES[0] },
    { IconComponent: IconClasses,    label: t('secretary.dashboard.kpi.activeClasses'),        value: s?.total_classes     ?? sections.length,    palette: PALETTES[1] },
    { IconComponent: IconTeacher,    label: t('secretary.dashboard.kpi.teachers'),             value: s?.total_teachers    ?? teachers.length,    palette: PALETTES[2] },
    { IconComponent: IconSupervisor, label: t('secretary.dashboard.kpi.supervisors'),          value: s?.total_supervisors ?? supervisors.length, palette: PALETTES[3] },
    { IconComponent: IconParents,    label: t('secretary.dashboard.kpi.parents'),              value: s?.total_parents     ?? parents.length,     palette: PALETTES[4] },
  ];

  const univCards = [
    { IconComponent: IconStudents,   label: t('secretary.dashboard.kpi.studentsEnrolledUniv'), value: s?.total_students    ?? students.length,                        palette: PALETTES[0] },
    { IconComponent: IconClasses,    label: t('secretary.dashboard.kpi.activeClasses'),         value: s?.total_classes     ?? sections.length,                        palette: PALETTES[1] },
    { IconComponent: IconTeacher,    label: t('secretary.dashboard.kpi.teachers'),              value: s?.total_teachers    ?? teachers.length,                        palette: PALETTES[2] },
    { IconComponent: IconDept,       label: t('secretary.dashboard.kpi.departments'),           value: s?.total_departments ?? (formOptions.departments || []).length,  palette: PALETTES[3] },
    { IconComponent: IconSpecialty,  label: t('secretary.dashboard.kpi.specialties'),           value: s?.total_specialties ?? (formOptions.specialties || []).length,  palette: PALETTES[4] },
  ];

  const cards = isUniversity ? univCards : ecoleCards;

  const ImportIcon = () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="7 10 12 15 17 10"/>
      <line x1="12" y1="15" x2="12" y2="3"/>
    </svg>
  );

  return (
    <div className="page dashboard-page">
      <header className="page-header">
        <div>
          <h1>{t('secretary.dashboard.pageTitle')}</h1>
          <p className="page-header__sub">
            {school.name} — {isUniversity ? t('secretary.dashboard.univType') : t('secretary.dashboard.schoolType')}
          </p>
        </div>
        {/* Import buttons */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="button" className="btn btn--ghost btn--sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }} onClick={() => setImportType('students')}>
            <ImportIcon /> {t('import.btnStudents')}
          </button>
          <button type="button" className="btn btn--ghost btn--sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }} onClick={() => setImportType('classes')}>
            <ImportIcon /> {t('import.btnClasses')}
          </button>
        </div>
      </header>

      <div className={`kpi-grid ${isUniversity ? 'kpi-grid--5' : ''}`}>
        {cards.map((c) => <KpiCard key={c.label} {...c} loading={loading} />)}
      </div>

      {importType && (
        <ImportModal importType={importType} onClose={() => setImportType(null)} />
      )}
    </div>
  );
}
