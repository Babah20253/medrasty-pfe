import React, { useMemo } from 'react';
import { useTeacher } from '../../context/TeacherContext';
import { useLanguage } from '../../context/LanguageContext';
import DataTable from '../../components/DataTable';

const Icon = ({ children, size = 22, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
);

const IconClasses  = (p) => <Icon {...p}><path d="M2 20h20M4 20V10M20 20V10"/><path d="M12 2 2 8h20L12 2z"/><rect x="8" y="14" width="3" height="6"/><rect x="13" y="14" width="3" height="6"/></Icon>;
const IconStudents = (p) => <Icon {...p}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></Icon>;
const IconSubjects = (p) => <Icon {...p}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><line x1="9" y1="9" x2="15" y2="9"/><line x1="9" y1="13" x2="15" y2="13"/></Icon>;
const IconGrades   = (p) => <Icon {...p}><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></Icon>;
const IconProgress = (p) => <Icon {...p}><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></Icon>;

const PALETTES = [
  { bg: 'rgba(70,95,255,0.12)',  stroke: '#465fff' },
  { bg: 'rgba(18,183,106,0.12)', stroke: '#12b76a' },
  { bg: 'rgba(251,101,20,0.12)', stroke: '#fb6514' },
  { bg: 'rgba(117,146,255,0.12)',stroke: '#7592ff' },
  { bg: 'rgba(248,193,54,0.12)', stroke: '#f8c136' },
];

function KpiCard({ IconComponent, label, value, palette, loading }) {
  const safeValue = loading ? '…' : (value === null || value === undefined ? '—' : value);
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

export default function TeacherDashboardPage() {
  const { t } = useLanguage();
  const { school, assignments, classStudents, subjects, grades, loading } = useTeacher();

  const isUniversity = school?.type === 'university';

  const uniqueClassCount   = new Set(assignments.map((a) => a.class_id).filter(Boolean)).size;
  const uniqueSubjectCount = new Set(assignments.map((a) => a.subject_id).filter(Boolean)).size;

  const cards = [
    { IconComponent: IconClasses,  label: t('teacher.dashboard.kpi.assignedClasses'),                                                               value: uniqueClassCount,   palette: PALETTES[0] },
    { IconComponent: IconStudents, label: isUniversity ? t('teacher.dashboard.kpi.studentsFollowed') : t('teacher.dashboard.kpi.studentsFollowedSchool'), value: classStudents.length, palette: PALETTES[1] },
    { IconComponent: IconSubjects, label: t('teacher.dashboard.kpi.subjects'),                                                                       value: uniqueSubjectCount, palette: PALETTES[2] },
    { IconComponent: IconGrades,   label: t('teacher.dashboard.kpi.grades'),                                                                         value: grades.length,      palette: PALETTES[3] },
    { IconComponent: IconProgress, label: t('teacher.dashboard.kpi.progress'),                                                                       value: '...',              palette: PALETTES[4] },
  ];

  const univColumns = useMemo(() => [
    { key: 'department_name',         label: t('teacher.dashboard.colDept')     },
    { key: 'specialty_name',          label: t('teacher.dashboard.colSpecialty') },
    { key: 'cycle_name',              label: t('teacher.dashboard.colCycle')     },
    { key: 'cycle_level_name',        label: t('teacher.dashboard.colLevel')     },
    { key: 'class_name',              label: t('teacher.dashboard.colClass')     },
    { key: 'structured_subject_name', label: t('teacher.dashboard.colSubject')   },
    { key: 'period_name',             label: t('teacher.dashboard.colPeriod')    },
  ], [t]);

  const ecoleColumns = useMemo(() => [
    { key: 'cycle_name',              label: t('teacher.dashboard.colCycle')   },
    { key: 'cycle_level_name',        label: t('teacher.dashboard.colLevel')   },
    { key: 'class_name',              label: t('teacher.dashboard.colClass')   },
    { key: 'structured_subject_name', label: t('teacher.dashboard.colSubject') },
  ], [t]);

  const columns = isUniversity ? univColumns : ecoleColumns;

  return (
    <div className="page dashboard-page">
      <header className="page-header">
        <div>
          <h1>{t('teacher.dashboard.pageTitle')} — {school.name || ''}</h1>
          <p className="page-header__sub">{isUniversity ? t('teacher.dashboard.univType') : t('teacher.dashboard.schoolType')}</p>
        </div>
      </header>

      <div className="kpi-grid kpi-grid--5">
        {cards.map((c) => (
          <KpiCard key={c.label} {...c} loading={loading} />
        ))}
      </div>

      <section style={{ marginTop: '2rem' }}>
        <h2 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '1rem' }}>
          {t('teacher.dashboard.assignments')}
          <span style={{ marginInlineStart: '0.5rem', fontSize: '0.8rem', fontWeight: 400, color: 'var(--text-muted)' }}>
            ({assignments.length})
          </span>
        </h2>
        <DataTable
          columns={columns}
          rows={assignments}
          emptyMessage={t('teacher.dashboard.noAssignments')}
        />
      </section>
    </div>
  );
}
