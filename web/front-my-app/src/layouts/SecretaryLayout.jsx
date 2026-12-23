import React from 'react';
import { Outlet } from 'react-router-dom';
import Backdrop from '../components/Backdrop';
import ToastContainer from '../components/ToastContainer';
import SecretarySidebar from '../components/secretary/SecretarySidebar';
import SecretaryTopBar from '../components/secretary/SecretaryTopBar';
import { useTheme } from '../components/TopBar';
import { SidebarProvider, useSidebar } from '../context/SidebarContext';
import { MeProvider } from '../context/MeContext';

function LayoutContent() {
  const { isExpanded, isHovered } = useSidebar();
  const { theme, toggle } = useTheme();
  const sidebarOffset = isExpanded || isHovered;

  return (
    <div className="app-shell app-shell--secretary">
      <div className="app-shell__sidebar-wrap">
        <SecretarySidebar />
        <Backdrop />
      </div>
      <div
        className={`app-main ${sidebarOffset ? 'app-main--expanded' : 'app-main--collapsed'}`}
      >
        <SecretaryTopBar theme={theme} onThemeToggle={toggle} />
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

export default function SecretaryLayout() {
  return (
    <MeProvider>
      <SidebarProvider>
        <LayoutContent />
      </SidebarProvider>
    </MeProvider>
  );
}
