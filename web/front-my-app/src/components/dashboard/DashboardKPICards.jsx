import React, { useMemo } from 'react';
import { useLanguage } from '../../context/LanguageContext';

const GIF_SIZE = 52;

const IconBuilding      = () => <img src={require('../icons/Institut.gif')}          width={GIF_SIZE} height={GIF_SIZE} alt="" style={{ objectFit: 'contain' }} />;
const IconCheckCircle   = () => <img src={require('../icons/Institut active.gif')}   width={GIF_SIZE} height={GIF_SIZE} alt="" style={{ objectFit: 'contain' }} />;
const IconSchool        = () => <img src={require('../icons/school_icone.gif')}       width={GIF_SIZE} height={GIF_SIZE} alt="" style={{ objectFit: 'contain' }} />;
const IconGraduationCap = () => <img src={require('../icons/university.png')}         width={GIF_SIZE} height={GIF_SIZE} alt="" style={{ objectFit: 'contain' }} />;
const IconUsers         = () => <img src={require('../icons/Utilisateur.gif')}        width={GIF_SIZE} height={GIF_SIZE} alt="" style={{ objectFit: 'contain' }} />;
const IconStudent       = () => <img src={require('../icons/totalstudent.png')}       width={GIF_SIZE} height={GIF_SIZE} alt="" style={{ objectFit: 'contain' }} />;

const COLORS = ['purple', 'red', 'success', 'info', 'orange', 'violet'];

function monthlyTrend(growthData) {
  if (!growthData || growthData.length < 2) return null;
  const sorted = [...growthData].sort((a, b) => a.month.localeCompare(b.month));
  const cur  = sorted[sorted.length - 1]?.count ?? 0;
  const prev = sorted[sorted.length - 2]?.count ?? 0;
  if (cur === 0 && prev === 0) return null;
  if (prev === 0) return { label: `+${cur}`, up: true };
  const diff = cur - prev;
  const pct  = Math.round((Math.abs(diff) / prev) * 100);
  return { label: `${diff >= 0 ? '+' : '-'}${pct}%`, up: diff >= 0 };
}

function KPICard({ IconComponent, label, value, trend, colorClass }) {
  return (
    <div className={`dashboard-report-card ${colorClass}`}>
      <div className="card-content">
        <span className="card-title">{label}</span>
        <span className="card-count">{value ?? '—'}</span>
        {trend && (
          <span className="card-desc">
            {trend.up ? '↑' : '↓'} {trend.label}
          </span>
        )}
      </div>
      <div className="card-icon-wrap">
        <IconComponent />
      </div>
    </div>
  );
}

export default function DashboardKPICards({ statistics }) {
  const { t } = useLanguage();

  const trendInstitutions = useMemo(
    () => monthlyTrend(statistics?.institutions_growth_by_month),
    [statistics]
  );
  const trendUsers = useMemo(
    () => monthlyTrend(statistics?.users_growth_by_month),
    [statistics]
  );

  const cards = [
    { IconComponent: IconBuilding,      label: t('dashboard.kpi.total'),        value: statistics?.total_institutions, trend: trendInstitutions, colorClass: COLORS[0] },
    { IconComponent: IconCheckCircle,   label: t('dashboard.kpi.active'),       value: statistics?.active_institutions, trend: null,             colorClass: COLORS[1] },
    { IconComponent: IconSchool,        label: t('dashboard.kpi.schools'),      value: statistics?.schools_count,       trend: null,             colorClass: COLORS[2] },
    { IconComponent: IconGraduationCap, label: t('dashboard.kpi.universities'), value: statistics?.universities_count,  trend: null,             colorClass: COLORS[3] },
    { IconComponent: IconUsers,         label: t('dashboard.kpi.users'),        value: statistics?.total_users,         trend: trendUsers,       colorClass: COLORS[4] },
    { IconComponent: IconStudent,       label: t('dashboard.kpi.students'),     value: statistics?.total_students,      trend: null,             colorClass: COLORS[5] },
  ];

  return (
    <div className="kpi-grid">
      {cards.map((c, i) => (
        <KPICard key={i} {...c} />
      ))}
    </div>
  );
}
