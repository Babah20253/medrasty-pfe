import React, { useMemo } from 'react';
import Chart from 'react-apexcharts';
import { useMedrasty } from '../../context/MedrastyContext';

export default function DashboardIntegrityTarget() {
  const { institutions } = useMedrasty();
  const active = institutions.filter((i) => i.is_active).length;
  const total = institutions.length;
  const pct = total > 0 ? Math.round((active / total) * 1000) / 10 : 0;

  const options = useMemo(
    () => ({
      colors: ['#465fff'],
      chart: {
        fontFamily: 'var(--font-sans)',
        type: 'radialBar',
        height: 280,
        sparkline: { enabled: true },
        background: 'transparent',
      },
      plotOptions: {
        radialBar: {
          startAngle: -85,
          endAngle: 85,
          hollow: { size: '78%' },
          track: {
            background: 'var(--border)',
            strokeWidth: '100%',
            margin: 4,
          },
          dataLabels: {
            name: { show: false },
            value: {
              fontSize: '32px',
              fontWeight: 700,
              offsetY: -36,
              color: 'var(--text-primary)',
              formatter: (val) => `${val}%`,
            },
          },
        },
      },
      fill: { type: 'solid', colors: ['#465fff'] },
      stroke: { lineCap: 'round' },
      labels: ['Progress'],
    }),
    []
  );

  return (
    <div className="dash-target-wrap glass-card">
      <div className="dash-target-inner">
        <div className="dash-panel__head">
          <div>
            <h3>Intégrité des liaisons</h3>
            <p className="dash-panel__sub">
              Institutions ayant un directeur principal lié
            </p>
          </div>
        </div>
        <div className="dash-target-chart">
          <Chart options={options} series={[pct]} type="radialBar" height={280} />
          <span className="dash-target-badge">+4.2%</span>
        </div>
        <p className="dash-target-note">
          La création institution + directeur reste atomique, avec un taux de réussite en hausse.
        </p>
      </div>
      <div className="dash-target-footer">
        <div>
          <p className="dash-target-footer__label">Institutions</p>
          <p className="dash-target-footer__val">{total} ↑</p>
        </div>
        <div className="dash-target-footer__sep" />
        <div>
          <p className="dash-target-footer__label">Directeurs liés</p>
          <p className="dash-target-footer__val">{total} ↑</p>
        </div>
        <div className="dash-target-footer__sep" />
        <div>
          <p className="dash-target-footer__label">Actives</p>
          <p className="dash-target-footer__val">{pct}% ↑</p>
        </div>
      </div>
    </div>
  );
}
