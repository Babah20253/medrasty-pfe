import React, { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Backdrop from '../components/Backdrop';
import Sidebar from '../components/Sidebar';
import TopBar from '../components/TopBar';
import ToastContainer from '../components/ToastContainer';
import { SidebarProvider, useSidebar } from '../context/SidebarContext';
import { MeProvider } from '../context/MeContext';
import { useLanguage } from '../context/LanguageContext';

function LayoutContent() {
  const { isExpanded, isHovered } = useSidebar();
  const { isRtl } = useLanguage();
  const sidebarOffset = isExpanded || isHovered;

  useEffect(() => {
    const prev = document.documentElement.getAttribute('data-theme');
    document.documentElement.setAttribute('data-theme', 'light');
    return () => {
      if (prev) document.documentElement.setAttribute('data-theme', prev);
      else document.documentElement.removeAttribute('data-theme');
    };
  }, []);

  const sidebarVar = sidebarOffset ? 'var(--sidebar-wide)' : 'var(--sidebar-narrow)';
  const mainStyle = isRtl
    ? { marginLeft: 0, marginRight: sidebarVar }
    : {};

  return (
    <div className="app-shell superadmin-shell">
      <div className="app-shell__sidebar-wrap">
        <Sidebar />
        <Backdrop />
      </div>
      <div
        className={`app-main ${sidebarOffset ? 'app-main--expanded' : 'app-main--collapsed'}`}
        style={mainStyle}
      >
        <TopBar theme="light" onThemeToggle={null} />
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

export default function SuperAdminLayout() {
  return (
    <MeProvider>
      <SidebarProvider>
        <LayoutContent />
      </SidebarProvider>
    </MeProvider>
  );
}
