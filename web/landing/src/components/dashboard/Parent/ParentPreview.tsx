import { getRoleById } from '@/lib/roles';

import { DashboardPreviewCard } from '../DashboardPreviewCard';

const ParentPreview = () => {
  const role = getRoleById('parent');
  if (!role) return null;

  return (
    <DashboardPreviewCard role={role}>
      <div className="space-y-2 text-xs text-gray-600">
        <div className="rounded bg-rose-50 px-2 py-1">
          <span className="font-medium text-rose-800">Sara M.</span>
          <span className="text-gray-500"> · Moyenne 14/20</span>
        </div>
        <div className="rounded bg-gray-100 px-2 py-1 text-gray-500">
          1 nouveau message enseignant
        </div>
      </div>
    </DashboardPreviewCard>
  );
};

export { ParentPreview };
