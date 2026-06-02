import React from 'react';
import Chart from 'react-apexcharts';
import { useMedrasty } from '../../context/MedrastyContext';

export default function DashboardStatisticsChart() {
  const { cycles, levels, modules, subjects } = useMedrasty();

  const options = {
    colors: ['#465FFF', '#9CB9FF'],
    chart: {
      fontFamily: 'var(--font-sans)',
      height: 300,
      type: 'area',
      toolbar: { show: false },
      background: 'transparent',
    },
    stroke: { curve: 'smooth', width: [2, 2] },
    fill: {
      type: 'gradient',
      gradient: { opacityFrom: 0.45, opacityTo: 0.05 },
    },
    markers: { size: 0 },
    grid: {
      borderColor: 'var(--border)',
      strokeDashArray: 4,
      xaxis: { lines: { show: false } },
    },
    dataLabels: { enabled: false },
    xaxis: {
      categories: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'],
      axisBorder: { show: false },
      axisTicks: { show: false },
      labels: { style: { colors: 'var(--text-muted)' } },
    },
    yaxis: {
      labels: { style: { colors: 'var(--text-muted)', fontSize: '12px' } },
    },
    legend: {
      show: true,
      position: 'top',
      labels: { colors: 'var(--text-secondary)' },
    },
  };

  const baseA = cycles.length + levels.length;
  const baseB = modules.length + subjects.length;
  const series = [
    {
      name: 'Cycles et niveaux',
      data: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((i) => Math.round(baseA * (0.4 + i * 0.05))),
    },
    {
      name: 'Modules et matières',
      data: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((i) => Math.round(baseB * (0.5 + i * 0.08))),
    },
  ];

  return (
    <div className="dash-panel glass-card dash-panel--wide">
      <div className="dash-panel__head dash-panel__head--stack">
        <div>
          <h3>Évolution académique globale</h3>
          <p className="dash-panel__sub">Suivi des structures communes et universitaires</p>
        </div>
      </div>
      <div className="dash-panel__chart dash-panel__chart--tall">
        <Chart options={options} series={series} type="area" height={300} />
      </div>
    </div>
  );
}
