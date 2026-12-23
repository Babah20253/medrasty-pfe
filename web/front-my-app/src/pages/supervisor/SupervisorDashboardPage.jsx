import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSupervisor } from '../../context/SupervisorContext';
import { useLanguage } from '../../context/LanguageContext';
import { apiGet } from '../../utils/api';

const Icon = ({ children, size = 26, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
);
const IconAbsence = (p) => <Icon {...p}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="17" y1="8" x2="23" y2="14"/><line x1="23" y1="8" x2="17" y2="14"/></Icon>;
const IconAnnonce = (p) => <Icon {...p}><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></Icon>;
const IconBell    = (p) => <Icon {...p}><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></Icon>;

const PALETTES = [
  { bg: 'rgba(229,62,62,0.12)',  stroke: '#e53e3e' },
  { bg: 'rgba(70,95,255,0.12)', stroke: '#465fff'  },
  { bg: 'rgba(251,101,20,0.12)',stroke: '#fb6514'  },
];

function KpiCard({ icon, label, value, palette, action, loading }) {
  const navigate = useNavigate();
  return (
    <div
      className="glass-card"
      onClick={action ? () => navigate(action) : undefined}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '1rem',
        padding: '1.25rem 1.5rem',
        cursor: action ? 'pointer' : 'default',
        borderInlineStart: `4px solid ${palette.stroke}`,
        transition: 'box-shadow 0.15s',
      }}
    >
      <div style={{
        width: 52, height: 52, borderRadius: '0.75rem',
        background: palette.bg,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0,
      }}>
        {React.cloneElement(icon, { size: 26, color: palette.stroke })}
      </div>
      <div style={{ minWidth: 0 }}>
        <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 500 }}>{label}</p>
        <strong style={{ fontSize: '2rem', fontWeight: 800, color: palette.stroke, lineHeight: 1.2 }}>
          {loading ? '…' : value}
        </strong>
      </div>
    </div>
  );
}

export default function SupervisorDashboardPage() {
  const { t } = useLanguage();
  const { school, loading: ctxLoading } = useSupervisor();

  const [stats, setStats]       = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
    apiGet('/api/operations/supervisor-dashboard/stats/')
      .then((d) => setStats(d))
      .catch(() => setStats(null))
      .finally(() => setStatsLoading(false));
  }, []);

  const loading = ctxLoading || statsLoading;

  const cards = [
    { icon: <IconAbsence />, label: t('supervisor.dashboard.kpi.absencesToday'),       value: stats?.absences_today       ?? '—', palette: PALETTES[0], action: '/supervisor/absences'      },
    { icon: <IconAnnonce />, label: t('supervisor.dashboard.kpi.announcementsSent'),   value: stats?.announcements_sent   ?? '—', palette: PALETTES[1], action: '/supervisor/annonces'      },
    { icon: <IconBell />,    label: t('supervisor.dashboard.kpi.unreadNotifications'), value: stats?.unread_notifications ?? '—', palette: PALETTES[2], action: '/supervisor/notifications' },
  ];

  return (
    <div className="page dashboard-page">
      <header className="page-header">
        <div>
          <h1>{t('supervisor.dashboard.pageTitle')} — {school?.name || ''}</h1>
          <p className="page-header__sub">
            {school?.type === 'university' ? t('supervisor.dashboard.univType') : t('supervisor.dashboard.schoolType')} · {t('supervisor.dashboard.role')}
          </p>
        </div>
      </header>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))',
        gap: '1rem',
      }}>
        {cards.map((c) => <KpiCard key={c.label} {...c} loading={loading} />)}
      </div>
    </div>
  );
}
