import React from 'react';
import { Outlet } from 'react-router-dom';
import Backdrop from '../components/Backdrop';
import ToastContainer from '../components/ToastContainer';
import ManagerSidebar from '../components/manager/ManagerSidebar';
import ManagerTopBar from '../components/manager/ManagerTopBar';
import { useTheme } from '../components/TopBar';
import { SidebarProvider, useSidebar } from '../context/SidebarContext';
import { MeProvider } from '../context/MeContext';

function LayoutContent() {
  const { isExpanded, isHovered } = useSidebar();
  const { theme, toggle } = useTheme();
  const sidebarOffset = isExpanded || isHovered;

  return (
    <div className="app-shell app-shell--manager">
      <div className="app-shell__sidebar-wrap">
        <ManagerSidebar />
        <Backdrop />
      </div>
      <div
        className={`app-main ${sidebarOffset ? 'app-main--expanded' : 'app-main--collapsed'}`}
      >
        <ManagerTopBar theme={theme} onThemeToggle={toggle} />
        <main className="page-content" style={{ paddingBottom: 'max(2.5rem, calc(64px + 0.5rem))' }}>
          <div className="page-inner">
            <Outlet />
          </div>
        </main>
      </div>
      <ToastContainer />
    </div>
  );
}

export default function ManagerLayout() {
  return (
    <MeProvider>
      <SidebarProvider>
        <LayoutContent />
      </SidebarProvider>
    </MeProvider>
  );
}
