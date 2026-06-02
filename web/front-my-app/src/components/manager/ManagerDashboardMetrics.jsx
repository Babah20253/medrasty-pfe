import React from 'react';
import { useManager } from '../../context/ManagerContext';

function MetricCard({ icon, label, value, hint }) {
  return (
    <div className="dash-metric glass-card">
      <div className="dash-metric__icon">{icon}</div>
      <div className="dash-metric__body">
        <span className="dash-metric__label">{label}</span>
        <h4 className="dash-metric__value">{value}</h4>
        {hint && <span className="dash-metric__hint">{hint}</span>}
      </div>
    </div>
  );
}

export default function ManagerDashboardMetrics() {
  const { students, staff, sections, attendance, transferRequests } = useManager();

  const activeStaff = staff.filter((s) => s.is_active).length;
  const pendingTransfers = transferRequests.filter((t) => t.status === 'pending').length;
  const today = '2026-05-20';
  const todayAbsent = attendance.filter(
    (a) => a.date === today && (a.status === 'absent' || a.status === 'late')
  ).length;

  return (
    <div className="dash-metrics">
      <MetricCard icon="👨‍🎓" label="Élèves inscrits" value={students.length} hint={`${sections.length} classes actives`} />
      <MetricCard icon="👩‍🏫" label="Personnel actif" value={activeStaff} hint={`sur ${staff.length} comptes`} />
      <MetricCard icon="🏫" label="Classes" value={sections.length} hint="cliquez une classe pour voir les élèves" />
      <MetricCard icon="📋" label="Transferts en attente" value={pendingTransfers} hint={`${todayAbsent} absences / retards aujourd'hui`} />
    </div>
  );
}
