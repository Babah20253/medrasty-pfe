import React from 'react';
import { Outlet } from 'react-router-dom';
import Backdrop from '../components/Backdrop';
import ToastContainer from '../components/ToastContainer';
import SupervisorSidebar from '../components/supervisor/SupervisorSidebar';
import SupervisorTopBar from '../components/supervisor/SupervisorTopBar';
import { useTheme } from '../components/TopBar';
import { SidebarProvider, useSidebar } from '../context/SidebarContext';

function LayoutContent() {
  const { isExpanded, isHovered } = useSidebar();
  const { theme, toggle } = useTheme();
  const sidebarOffset = isExpanded || isHovered;

  return (
    <div className="app-shell app-shell--supervisor">
      <div className="app-shell__sidebar-wrap">
        <SupervisorSidebar />
        <Backdrop />
      </div>
      <div className={`app-main ${sidebarOffset ? 'app-main--expanded' : 'app-main--collapsed'}`}>
        <SupervisorTopBar theme={theme} onThemeToggle={toggle} />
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

export default function SupervisorLayout() {
  return (
    <SidebarProvider>
      <LayoutContent />
    </SidebarProvider>
  );
}
