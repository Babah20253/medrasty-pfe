import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useManager } from '../../context/ManagerContext';
import ComponentCard from '../ComponentCard';

export default function ManagerAttendanceChart() {
  const { attendance } = useManager();

  const data = useMemo(() => {
    const byDate = {};
    attendance.forEach((a) => {
      if (!byDate[a.date]) byDate[a.date] = { date: a.date, present: 0, absent: 0, late: 0 };
      if (a.status === 'present') byDate[a.date].present += 1;
      else if (a.status === 'absent') byDate[a.date].absent += 1;
      else if (a.status === 'late') byDate[a.date].late += 1;
    });
    return Object.values(byDate).sort((a, b) => a.date.localeCompare(b.date));
  }, [attendance]);

  return (
    <ComponentCard title="Présences & absences (aperçu)">
      <div className="chart-box" style={{ height: 280 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="date" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
            <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
            <Tooltip />
            <Bar dataKey="present" name="Présents" fill="var(--chart-2)" stackId="a" />
            <Bar dataKey="late" name="Retards" fill="var(--chart-3)" stackId="a" />
            <Bar dataKey="absent" name="Absents" fill="var(--danger)" stackId="a" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ComponentCard>
  );
}
