import React, { useMemo, useState } from 'react';
import { useManager } from '../../context/ManagerContext';
import { useLanguage } from '../../context/LanguageContext';
import ImportModal from '../../components/ImportModal';

/* ——— Shared icon component ——— */
const Icon = ({ children, size = 22, color = 'currentColor' }) => (
  <svg
    width={size} height={size} viewBox="0 0 24 24"
    fill="none" stroke={color}
    strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"
    aria-hidden
  >
    {children}
  </svg>
);

const IconClasses   = (p) => <Icon {...p}><path d="M2 20h20M4 20V10M20 20V10"/><path d="M12 2 2 8h20L12 2z"/><rect x="8" y="14" width="3" height="6"/><rect x="13" y="14" width="3" height="6"/></Icon>;
const IconStudents  = (p) => <Icon {...p}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></Icon>;
const IconTeacher   = (p) => <Icon {...p}><circle cx="12" cy="8" r="4"/><path d="M6 20v-2a6 6 0 0 1 12 0v2"/><path d="M2 12h3M19 12h3"/></Icon>;
const IconSecretary = (p) => <Icon {...p}><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M8 10h8M8 14h4"/></Icon>;
const IconParents   = (p) => <Icon {...p}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/><path d="M4 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4"/><path d="M20 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4"/></Icon>;
const IconPending   = (p) => <Icon {...p}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></Icon>;
const IconDept      = (p) => <Icon {...p}><path d="M3 21h18M3 7l9-4 9 4M4 7v14M20 7v14M9 21V11h6v10"/></Icon>;
const IconSpecialty = (p) => <Icon {...p}><path d="M22 10v6M12 2 2 7l10 5 10-5-10-5z"/><path d="M6 9.5v5a6 6 0 0 0 12 0v-5"/></Icon>;

/* ——— Colour palettes (matches SuperAdmin style) ——— */
const PALETTES = [
  { bg: 'rgba(70,95,255,0.12)',   stroke: '#465fff' },
  { bg: 'rgba(18,183,106,0.12)', stroke: '#12b76a' },
  { bg: 'rgba(251,101,20,0.12)', stroke: '#fb6514' },
  { bg: 'rgba(117,146,255,0.12)',stroke: '#7592ff' },
  { bg: 'rgba(248,193,54,0.12)', stroke: '#f8c136' },
  { bg: 'rgba(240,68,56,0.12)',  stroke: '#f04438' },
];

/* ——— KPI card (same structure as SuperAdmin) ——— */
function KpiCard({ IconComponent, label, value, palette, loading }) {
  return (
    <div className="kpi-card glass-card">
      <div className="kpi-card__top">
        <div className="kpi-card__icon-wrap" style={{ background: palette.bg }}>
          <IconComponent size={22} color={palette.stroke} />
        </div>
      </div>
      <div className="kpi-card__body">
        <span className="kpi-card__label">{label}</span>
        <strong className="kpi-card__value">{loading ? '…' : value}</strong>
      </div>
    </div>
  );
}

/* ——— École dashboard ——— */
function EcoleDashboard({ sections, students, staff, transferRequests, loading, t }) {
  const activeClasses  = sections.filter((s) => s.is_active).length;
  const totalStudents  = students.length;
  const teachers       = staff.filter((m) => m.role === 'teacher').length;
  const secretaries    = staff.filter((m) => m.role === 'secretary').length;
  const parents        = staff.filter((m) => m.role === 'parent').length;
  const pendingRequests= transferRequests.filter((tr) => tr.status === 'pending').length;

  const cards = [
    { IconComponent: IconClasses,   label: t('manager.dashboard.kpi.activeClasses'),    value: activeClasses,   palette: PALETTES[0] },
    { IconComponent: IconStudents,  label: t('manager.dashboard.kpi.studentsEnrolled'), value: totalStudents,   palette: PALETTES[1] },
    { IconComponent: IconTeacher,   label: t('manager.dashboard.kpi.teachers'),         value: teachers,        palette: PALETTES[2] },
    { IconComponent: IconSecretary, label: t('manager.dashboard.kpi.secretaries'),      value: secretaries,     palette: PALETTES[3] },
    { IconComponent: IconParents,   label: t('manager.dashboard.kpi.parents'),          value: parents,         palette: PALETTES[4] },
    { IconComponent: IconPending,   label: t('manager.dashboard.kpi.pendingRequests'),  value: pendingRequests, palette: PALETTES[5] },
  ];

  return <div className="kpi-grid">{cards.map((c) => <KpiCard key={c.label} {...c} loading={loading} />)}</div>;
}

/* ——— Université dashboard ——— */
function UniversiteDashboard({ sections, students, staff, universityStats, loading, t }) {
  const totalDepts    = universityStats?.total_departments ?? '—';
  const totalSpecialties = universityStats?.total_specialties ?? '—';
  const totalStudents = students.length;
  const totalClasses  = sections.length;
  const teachers      = staff.filter((m) => m.role === 'teacher').length;

  const row1Cards = [
    { IconComponent: IconDept,      label: t('manager.dashboard.kpi.departments'), value: totalDepts,       palette: PALETTES[0] },
    { IconComponent: IconSpecialty, label: t('manager.dashboard.kpi.specialties'), value: totalSpecialties, palette: PALETTES[1] },
    { IconComponent: IconStudents,  label: t('manager.dashboard.kpi.students'),    value: totalStudents,    palette: PALETTES[2] },
    { IconComponent: IconClasses,   label: t('manager.dashboard.kpi.classes'),     value: totalClasses,     palette: PALETTES[3] },
    { IconComponent: IconTeacher,   label: t('manager.dashboard.kpi.teachers'),    value: teachers,         palette: PALETTES[4] },
  ];

  /* Flatten specialties from universityStats for row 2 */
  const specialtyRows = useMemo(() => {
    if (!universityStats?.departments) return [];
    return universityStats.departments.flatMap((dept) =>
      (dept.specialties || []).map((sp) => ({
        id: sp.specialty_id,
        dept: dept.department_name,
        name: sp.specialty_name,
        count: sp.students_count,
      }))
    );
  }, [universityStats]);

  return (
    <>
      {/* Row 1 — 5 cards */}
      <div className="kpi-grid kpi-grid--5">
        {row1Cards.map((c) => <KpiCard key={c.label} {...c} loading={loading} />)}
      </div>

      {/* Row 2 — students per specialty */}
      {specialtyRows.length > 0 && (
        <div className="glass-card" style={{ marginTop: '1.5rem', padding: '1.25rem 1.5rem' }}>
          <h3 className="card-title" style={{ marginBottom: '1rem' }}>{t('manager.dashboard.table.title')}</h3>
          <div className="table-wrap" style={{ overflow: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('manager.dashboard.table.colDept')}</th>
                  <th>{t('manager.dashboard.table.colSpecialty')}</th>
                  <th style={{ textAlign: 'end' }}>{t('manager.dashboard.table.colStudents')}</th>
                </tr>
              </thead>
              <tbody>
                {specialtyRows.map((sp) => (
                  <tr key={sp.id}>
                    <td>{sp.dept}</td>
                    <td>{sp.name}</td>
                    <td style={{ textAlign: 'end' }}>
                      <strong>{sp.count}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}

const ImportIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="7 10 12 15 17 10"/>
    <line x1="12" y1="15" x2="12" y2="3"/>
  </svg>
);

/* ——— Main page ——— */
export default function ManagerDashboardPage() {
  const { t } = useLanguage();
  const {
    school, sections, students, staff,
    transferRequests, universityStats, loading,
  } = useManager();
  const [importType, setImportType] = useState(null);

  const isUniversity = school?.type === 'university';

  return (
    <div className="page dashboard-page">
      <header className="page-header">
        <div>
          <h1>{t('manager.dashboard.pageTitle')}</h1>
          <p className="page-header__sub">
            {school.name} — {isUniversity ? t('manager.dashboard.univType') : t('manager.dashboard.schoolType')}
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
          <button type="button" className="btn btn--ghost btn--sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }} onClick={() => setImportType('school_subjects')}>
            <ImportIcon /> {t('import.btnSchoolSubjects')}
          </button>
          {isUniversity && (
            <button type="button" className="btn btn--ghost btn--sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }} onClick={() => setImportType('university_subjects')}>
              <ImportIcon /> {t('import.btnUnivSubjects')}
            </button>
          )}
        </div>
      </header>

      {isUniversity ? (
        <UniversiteDashboard
          sections={sections}
          students={students}
          staff={staff}
          universityStats={universityStats}
          loading={loading}
          t={t}
        />
      ) : (
        <EcoleDashboard
          sections={sections}
          students={students}
          staff={staff}
          transferRequests={transferRequests}
          loading={loading}
          t={t}
        />
      )}

      {importType && (
        <ImportModal importType={importType} onClose={() => setImportType(null)} />
      )}
    </div>
  );
}
