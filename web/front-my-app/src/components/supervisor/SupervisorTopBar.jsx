import React from 'react';
import DashboardTopBar from '../header/DashboardTopBar';
import SupervisorUserMenu from './SupervisorUserMenu';

export default function SupervisorTopBar() {
  return <DashboardTopBar homeLink="/supervisor" userMenu={<SupervisorUserMenu />} />;
}
