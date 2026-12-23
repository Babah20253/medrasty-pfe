import React from 'react';
import DashboardTopBar from '../header/DashboardTopBar';
import SecretaryUserMenu from './SecretaryUserMenu';

export default function SecretaryTopBar() {
  return <DashboardTopBar homeLink="/secretary" userMenu={<SecretaryUserMenu />} />;
}
