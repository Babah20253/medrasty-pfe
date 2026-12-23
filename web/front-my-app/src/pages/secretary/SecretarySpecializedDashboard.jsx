import React from 'react';
import { useSecretary } from '../../context/SecretaryContext';
import { useLanguage } from '../../context/LanguageContext';

const Icon = ({ children, size = 22, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
);

const IconStudents = (p) => <Icon {...p}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></Icon>;
const IconClasses  = (p) => <Icon {...p}><path d="M2 20h20M4 20V10M20 20V10"/><path d="M12 2 2 8h20L12 2z"/><rect x="8" y="14" width="3" height="6"/><rect x="13" y="14" width="3" height="6"/></Icon>;
const IconTeacher  = (p) => <Icon {...p}><circle cx="12" cy="8" r="4"/><path d="M6 20v-2a6 6 0 0 1 12 0v2"/><path d="M2 12h3M19 12h3"/></Icon>;
const IconScope    = (p) => <Icon {...p}><circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83"/></Icon>;

const PALETTES = [
  { bg: 'rgba(70,95,255,0.12)',   stroke: '#465fff' },
  { bg: 'rgba(18,183,106,0.12)', stroke: '#12b76a' },
  { bg: 'rgba(251,101,20,0.12)', stroke: '#fb6514' },
  { bg: 'rgba(117,146,255,0.12)',stroke: '#7592ff' },
];

function KpiCard({ IconComponent, label, value, palette, loading }) {
  const safeValue = loading ? '…' : (value ?? '—');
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

function ScopeBanner({ scope, schoolName }) {
  const { t } = useLanguage();
  const cycleLabels = { primary: t('manager.createSecretairePage.cycle_primary'), college: t('manager.createSecretairePage.cycle_college'), high_school: t('manager.createSecretairePage.cycle_high_school') };
  const display = scope.scope_display || (
    scope.specialty_name ? t('ui.specDash.specialty', { name: scope.specialty_name }) :
    scope.department_name ? t('ui.specDash.department', { name: scope.department_name }) :
    scope.school_cycle ? t('ui.specDash.cycle', { name: cycleLabels[scope.school_cycle] || scope.school_cycle }) :
    t('ui.specDash.limited')
  );

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '0.75rem',
      background: 'rgba(70,95,255,0.08)', border: '1px solid rgba(70,95,255,0.25)',
      borderRadius: '0.75rem', padding: '0.85rem 1.25rem', marginBottom: '1.5rem',
    }}>
      <div style={{
        width: 36, height: 36, borderRadius: '50%',
        background: 'rgba(70,95,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      }}>
        <IconScope size={18} color="#465fff" />
      </div>
      <div>
        <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--color-muted)', fontWeight: 500 }}>
          {t('ui.specDash.accessScope', { school: schoolName })}
        </p>
        <p style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700, color: '#465fff' }}>{display}</p>
      </div>
      <span style={{
        marginInlineStart: 'auto', fontSize: '0.72rem', fontWeight: 600,
        background: 'rgba(70,95,255,0.15)', color: '#465fff',
        borderRadius: '999px', padding: '0.25rem 0.75rem', whiteSpace: 'nowrap',
      }}>
        {t('ui.specDash.badge')}
      </span>
    </div>
  );
}

export default function SecretarySpecializedDashboard({ scope }) {
  const { school, secretaryStats, loading } = useSecretary();
  const { t } = useLanguage();

  const s = secretaryStats;
  const isLoading = loading;

  const cards = [
    { IconComponent: IconStudents, label: t('secretary.dashboard.kpi.studentsEnrolled'), value: s?.total_students, palette: PALETTES[0] },
    { IconComponent: IconClasses,  label: t('secretary.dashboard.kpi.activeClasses'),    value: s?.total_classes,  palette: PALETTES[1] },
    { IconComponent: IconTeacher,  label: t('secretary.dashboard.kpi.teachers'),          value: s?.total_teachers, palette: PALETTES[2] },
  ];

  return (
    <div className="page dashboard-page">
      <header className="page-header">
        <div>
          <h1>{t('secretary.dashboard.pageTitle')}</h1>
          <p className="page-header__sub">
            {school?.name} — {school?.type === 'university' ? t('secretary.dashboard.univType') : t('secretary.dashboard.schoolType')}
          </p>
        </div>
      </header>

      <ScopeBanner scope={scope} schoolName={school?.name || ''} />

      <div className="kpi-grid">
        {cards.map((c) => <KpiCard key={c.label} {...c} loading={isLoading} />)}
      </div>
    </div>
  );
}
