import React from 'react';
import DashboardTopBar from '../header/DashboardTopBar';
import TeacherUserMenu from './TeacherUserMenu';

export default function TeacherTopBar() {
  return <DashboardTopBar homeLink="/teacher" userMenu={<TeacherUserMenu />} />;
}
