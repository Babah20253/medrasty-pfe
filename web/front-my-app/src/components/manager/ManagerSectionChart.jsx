import React, { useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { useManager } from '../../context/ManagerContext';
import ComponentCard from '../ComponentCard';

const COLORS = ['#3b82f6', '#38bdf8', '#f59e0b', '#22d3ee', '#94a3b8'];

export default function ManagerSectionChart() {
  const { students, sections } = useManager();

  const data = useMemo(() => {
    return sections.map((sec) => ({
      name: sec.name,
      value: students.filter((s) => s.section_id === sec.id).length,
    }));
  }, [students, sections]);

  return (
    <ComponentCard title="Répartition des élèves par classe">
      <div className="chart-box" style={{ height: 280 }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label>
              {data.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </ComponentCard>
  );
}
