import React from 'react';
import DashboardKPICards from '../components/dashboard/DashboardKPICards';
import DashboardTopInstitutions from '../components/dashboard/DashboardTopInstitutions';

export default function DashboardPage() {
  return (
    <div className="page dashboard-page">
      <DashboardKPICards />
      <div className="dashboard-section">
        <DashboardTopInstitutions />
      </div>
    </div>
  );
}
