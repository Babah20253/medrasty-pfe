import React from 'react';
import { Outlet } from 'react-router-dom';
import Backdrop from '../components/Backdrop';
import Sidebar from '../components/Sidebar';
import TopBar, { useTheme } from '../components/TopBar';
import ToastContainer from '../components/ToastContainer';
import { SidebarProvider, useSidebar } from '../context/SidebarContext';

function LayoutContent() {
  const { isExpanded, isHovered } = useSidebar();
  const { theme, toggle } = useTheme();
  const sidebarOffset = isExpanded || isHovered;

  return (
    <div className="app-shell">
      <div className="app-shell__sidebar-wrap">
        <Sidebar />
        <Backdrop />
      </div>
      <div
        className={`app-main ${sidebarOffset ? 'app-main--expanded' : 'app-main--collapsed'}`}
      >
        <TopBar theme={theme} onThemeToggle={toggle} />
        <main className="page-content">
          <div className="page-inner">
            <Outlet />
          </div>
        </main>
      </div>
      <ToastContainer />
    </div>
  );
}

export default function SuperAdminLayout() {
  return (
    <SidebarProvider>
      <LayoutContent />
    </SidebarProvider>
  );
}
