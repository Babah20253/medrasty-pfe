import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useMedrasty } from '../../context/MedrastyContext';

/* ——— SVG icons ——— */
const Icon = ({ children, size = 22, color = 'currentColor' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    stroke={color}
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    {children}
  </svg>
);

const IconBuilding = (p) => (
  <Icon {...p}>
    <path d="M3 21h18M3 7l9-4 9 4M4 7v14M20 7v14M9 21V11h6v10" />
  </Icon>
);

const IconCheckCircle = (p) => (
  <Icon {...p}>
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
    <polyline points="22 4 12 14.01 9 11.01" />
  </Icon>
);

const IconSchool = (p) => (
  <Icon {...p}>
    <path d="M2 20h20M4 20V10M20 20V10" />
    <path d="M12 2 2 8h20L12 2z" />
    <rect x="8" y="14" width="3" height="6" />
    <rect x="13" y="14" width="3" height="6" />
  </Icon>
);

const IconGraduationCap = (p) => (
  <Icon {...p}>
    <path d="M22 10v6M12 2 2 7l10 5 10-5-10-5z" />
    <path d="M6 9.5v5a6 6 0 0 0 12 0v-5" />
  </Icon>
);

const IconUsers = (p) => (
  <Icon {...p}>
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </Icon>
);

const IconStudent = (p) => (
  <Icon {...p}>
    <path d="M12 14a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />
    <path d="M6 20v-1a6 6 0 0 1 12 0v1" />
    <path d="M3 10h1M20 10h1M12 3V2" />
  </Icon>
);

/* ——— colour palette per card ——— */
const PALETTES = [
  { bg: 'rgba(70,95,255,0.12)',  stroke: '#465fff' },
  { bg: 'rgba(18,183,106,0.12)', stroke: '#12b76a' },
  { bg: 'rgba(251,101,20,0.12)', stroke: '#fb6514' },
  { bg: 'rgba(117,146,255,0.12)',stroke: '#7592ff' },
  { bg: 'rgba(18,183,106,0.12)', stroke: '#12b76a' },
  { bg: 'rgba(240,68,56,0.12)',  stroke: '#f04438' },
];

function getMonthlyTrend(items, dateField = 'created_at') {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const prevY = m === 0 ? y - 1 : y;
  const prevM = m === 0 ? 11 : m - 1;

  const cur = items.filter((i) => {
    const d = new Date(i[dateField]);
    return d.getFullYear() === y && d.getMonth() === m;
  }).length;

  const prev = items.filter((i) => {
    const d = new Date(i[dateField]);
    return d.getFullYear() === prevY && d.getMonth() === prevM;
  }).length;

  if (cur === 0 && prev === 0) return null;
  if (prev === 0) return { label: `+${cur} ce mois`, up: true };
  const diff = cur - prev;
  const pct = Math.round((Math.abs(diff) / prev) * 100);
  return { label: `${diff >= 0 ? '+' : '-'}${pct}%`, up: diff >= 0 };
}

function KPICard({ IconComponent, label, value, trend, to, palette }) {
  return (
    <div className="kpi-card glass-card">
      <div className="kpi-card__top">
        <div
          className="kpi-card__icon-wrap"
          style={{ background: palette.bg }}
        >
          <IconComponent size={22} color={palette.stroke} />
        </div>
        {trend && (
          <span
            className={`dash-metric__badge ${
              trend.up ? 'dash-metric__badge--up' : 'dash-metric__badge--down'
            }`}
          >
            {trend.up ? '↑' : '↓'} {trend.label}
          </span>
        )}
      </div>
      <div className="kpi-card__body">
        <span className="kpi-card__label">{label}</span>
        <strong className="kpi-card__value">{value}</strong>
      </div>
      <div className="kpi-card__footer">
        <Link to={to} className="btn btn--ghost btn--sm kpi-card__detail-btn">
          Voir détails →
        </Link>
      </div>
    </div>
  );
}

export default function DashboardKPICards() {
  const { institutions } = useMedrasty();

  const active = useMemo(() => institutions.filter((i) => i.is_active), [institutions]);
  const schools = useMemo(() => institutions.filter((i) => i.type === 'school'), [institutions]);
  const universities = useMemo(
    () => institutions.filter((i) => i.type === 'university'),
    [institutions]
  );

  const trendAll    = useMemo(() => getMonthlyTrend(institutions), [institutions]);
  const trendActive = useMemo(() => getMonthlyTrend(active),       [active]);
  const trendSchools= useMemo(() => getMonthlyTrend(schools),      [schools]);
  const trendUnivs  = useMemo(() => getMonthlyTrend(universities), [universities]);

  const cards = [
    { IconComponent: IconBuilding,      label: 'Total institutions',    value: institutions.length, trend: trendAll,    to: '/institutions' },
    { IconComponent: IconCheckCircle,   label: 'Institutions actives',  value: active.length,       trend: trendActive, to: '/institutions' },
    { IconComponent: IconSchool,        label: 'Total écoles',          value: schools.length,      trend: trendSchools,to: '/ecoles'       },
    { IconComponent: IconGraduationCap, label: 'Total universités',     value: universities.length, trend: trendUnivs,  to: '/universites'  },
    { IconComponent: IconUsers,         label: 'Total utilisateurs',    value: institutions.length, trend: null,        to: '/institutions' },
    { IconComponent: IconStudent,       label: 'Total élèves',          value: 0,                   trend: null,        to: '/'             },
  ];

  return (
    <div className="kpi-grid">
      {cards.map((c, i) => (
        <KPICard key={c.label} {...c} palette={PALETTES[i]} />
      ))}
    </div>
  );
}
