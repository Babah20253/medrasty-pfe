import React from 'react';
import DashboardTopBar from '../header/DashboardTopBar';
import ManagerUserMenu from './ManagerUserMenu';

export default function ManagerTopBar() {
  return <DashboardTopBar homeLink="/manager" userMenu={<ManagerUserMenu />} />;
}
