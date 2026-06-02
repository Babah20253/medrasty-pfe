import { getRoleById } from '@/lib/roles';

import { DashboardPreviewCard } from '../DashboardPreviewCard';

const SupervisorPreview = () => {
  const role = getRoleById('supervisor');
  if (!role) return null;

  return (
    <DashboardPreviewCard role={role}>
      <div className="space-y-2 text-xs">
        <div className="rounded bg-orange-50 px-2 py-1 text-orange-800">
          3 classes à suivre aujourd&apos;hui
        </div>
        <div className="h-2 w-full rounded-full bg-gray-200">
          <div className="h-2 w-3/4 rounded-full bg-orange-500" />
        </div>
        <p className="text-gray-500">Supervision · 75% complété</p>
      </div>
    </DashboardPreviewCard>
  );
};

export { SupervisorPreview };
