import type { ReactNode } from 'react';

import type { RoleConfig } from '@/lib/roles';
import { ACCENT_STYLES } from '@/lib/roles';

import { RoleIcon } from '../medrasty/RoleIcon';

type DashboardPreviewCardProps = {
  role: RoleConfig;
  children: ReactNode;
};

const DashboardPreviewCard = ({
  role,
  children,
}: DashboardPreviewCardProps) => {
  const accent = ACCENT_STYLES[role.accent];
  return (
    <div
      className={`overflow-hidden rounded-lg border bg-white shadow-sm ${accent.border}`}
    >
      <div className={`flex items-center gap-2 px-3 py-2 ${accent.bgMuted}`}>
        <span className={`inline-flex h-7 w-7 items-center justify-center rounded-md bg-white/70 ${accent.text}`} aria-hidden>
          <RoleIcon roleId={role.id} className="h-4 w-4" />
        </span>
        <span className={`text-sm font-semibold ${accent.text}`}>
          {role.dashboardTitle}
        </span>
      </div>
      <div className="p-3">{children}</div>
    </div>
  );
};

export { DashboardPreviewCard };
