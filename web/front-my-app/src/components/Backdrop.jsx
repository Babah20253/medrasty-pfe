import React from 'react';
import { useSidebar } from '../context/SidebarContext';

export default function Backdrop() {
  const { isMobileOpen, closeMobile } = useSidebar();
  if (!isMobileOpen) return null;
  return (
    <div
      className="sidebar-backdrop"
      onClick={closeMobile}
      onKeyDown={(e) => e.key === 'Escape' && closeMobile()}
      role="presentation"
      aria-hidden
    />
  );
}
