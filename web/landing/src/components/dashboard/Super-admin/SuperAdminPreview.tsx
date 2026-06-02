import { getRoleById } from '@/lib/roles';

import { DashboardPreviewCard } from '../DashboardPreviewCard';

const SuperAdminPreview = () => {
  const role = getRoleById('super-admin');
  if (!role) return null;

  return (
    <DashboardPreviewCard role={role}>
      <div className="space-y-2 text-xs text-gray-600">
        <div className="flex justify-between rounded bg-gray-100 px-2 py-1">
          <span>Utilisateurs actifs</span>
          <span className="font-semibold text-gray-800">1 248</span>
        </div>
        <div className="flex justify-between rounded bg-gray-100 px-2 py-1">
          <span>Établissements</span>
          <span className="font-semibold text-gray-800">12</span>
        </div>
        <div className="h-8 rounded bg-violet-100" />
      </div>
    </DashboardPreviewCard>
  );
};

export { SuperAdminPreview };
