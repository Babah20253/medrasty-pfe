import React, { useMemo } from 'react';
import Chart from 'react-apexcharts';
import { useMedrasty } from '../../context/MedrastyContext';

const MONTHS = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];

export default function DashboardMonthlyInstitutionsChart() {
  const { institutions } = useMedrasty();

  const { univData, schoolData } = useMemo(() => {
    const u = Array(12).fill(0);
    const s = Array(12).fill(0);
    institutions.forEach((inst) => {
      const d = new Date(inst.created_at);
      const m = d.getMonth();
      if (inst.type === 'university') u[m] += 1;
      else s[m] += 1;
    });
    return { univData: u, schoolData: s };
  }, [institutions]);

  const options = {
    colors: ['var(--chart-1)', '#22c55e'],
    chart: {
      fontFamily: 'var(--font-sans)',
      type: 'bar',
      height: 200,
      toolbar: { show: false },
      background: 'transparent',
    },
    plotOptions: {
      bar: {
        horizontal: false,
        columnWidth: '42%',
        borderRadius: 6,
        borderRadiusApplication: 'end',
      },
    },
    dataLabels: { enabled: false },
    stroke: { show: true, width: 3, colors: ['transparent'] },
    xaxis: {
      categories: MONTHS,
      axisBorder: { show: false },
      axisTicks: { show: false },
      labels: { style: { colors: 'var(--text-muted)' } },
    },
    yaxis: {
      labels: { style: { colors: 'var(--text-muted)' } },
    },
    legend: {
      show: true,
      position: 'top',
      horizontalAlign: 'left',
      labels: { colors: 'var(--text-secondary)' },
    },
    grid: {
      borderColor: 'var(--border)',
      strokeDashArray: 4,
    },
    theme: { mode: document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark' },
  };

  const series = [
    { name: 'Universités', data: univData },
    { name: 'Écoles', data: schoolData },
  ];

  return (
    <div className="dash-panel glass-card">
      <div className="dash-panel__head">
        <h3>Institutions créées par mois</h3>
      </div>
      <div className="dash-panel__chart">
        <Chart options={options} series={series} type="bar" height={200} />
      </div>
    </div>
  );
}
