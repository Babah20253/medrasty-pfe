import React from 'react';
import DashboardTopBar from '../header/DashboardTopBar';
import ParentUserMenu from './ParentUserMenu';

export default function ParentTopBar() {
  return <DashboardTopBar homeLink="/parent" userMenu={<ParentUserMenu />} />;
}
