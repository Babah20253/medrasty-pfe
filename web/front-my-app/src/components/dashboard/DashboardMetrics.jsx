import React from 'react';
import { useMedrasty } from '../../context/MedrastyContext';

function MetricCard({ icon, label, value, trend, trendUp }) {
  return (
    <div className="dash-metric glass-card">
      <div className="dash-metric__icon">{icon}</div>
      <div className="dash-metric__body">
        <span className="dash-metric__label">{label}</span>
        <div className="dash-metric__row">
          <h4 className="dash-metric__value">{value}</h4>
          <span className={`dash-metric__badge ${trendUp ? 'dash-metric__badge--up' : 'dash-metric__badge--down'}`}>
            {trendUp ? '↑' : '↓'} {trend}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function DashboardMetrics() {
  const { institutions } = useMedrasty();
  const active = institutions.filter((i) => i.is_active).length;
  const total = institutions.length;
  const directors = total;
  const pct = total > 0 ? Math.round((active / total) * 100) : 0;

  return (
    <div className="dash-metrics">
      <MetricCard
        icon="🏢"
        label="Institutions actives"
        value={active}
        trend={`${pct}%`}
        trendUp={active >= total / 2}
      />
      <MetricCard
        icon="👤"
        label="Directeurs liés"
        value={directors}
        trend="100%"
        trendUp
      />
    </div>
  );
}
